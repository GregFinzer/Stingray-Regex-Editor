//! Byte-oriented engines run in a short-lived worker process.
use super::{Compiled, Outcome, Rows};
use std::{
    ffi::{CStr, CString, c_char, c_void},
    ptr,
};
use stream_pcre_sys as pcre;

unsafe extern "C" {
    fn posix_compile(pattern: *const c_char, extended: bool, ignore_case: bool) -> *mut c_void;
    fn posix_release(pattern: *mut c_void);
    fn posix_search(
        pattern: *mut c_void,
        text: *const c_char,
        length: i32,
        start: i32,
        spans: *mut i32,
        capacity: i32,
    ) -> i32;
}

enum Native {
    Posix(*mut c_void),
    Legacy(*mut pcre::pcre),
}

impl Drop for Native {
    fn drop(&mut self) {
        // Each compiled handle has one owner. Vendored PCRE uses the default C allocator.
        unsafe {
            match *self {
                Self::Posix(p) => posix_release(p),
                Self::Legacy(p) => libc::free(p.cast()),
            }
        }
    }
}

impl Native {
    fn compiled(self) -> Compiled {
        Compiled {
            names: vec![],
            search: Box::new(move |text, limit| self.find(text, limit)),
        }
    }

    fn find(&self, text: &str, limit: usize) -> Outcome<Rows> {
        let mut rows = vec![];
        let mut start = 0;
        // PCRE requires three integers per capture, including the entire match.
        let mut spans = [-1; 3 * 256];
        while start <= text.len() && rows.len() < limit {
            let count = self.search(text, start, &mut spans);
            if count == -1 {
                break;
            }
            if count <= 0 {
                return Err("Match failed or exceeded the capture limit.".into());
            }
            rows.push(
                spans
                    .as_chunks::<2>()
                    .0
                    .iter()
                    .take(count as usize)
                    .map(|pair| (pair[0] >= 0).then_some((pair[0] as usize, pair[1] as usize)))
                    .collect(),
            );
            start = spans[1] as usize + usize::from(spans[0] == spans[1]);
        }
        Ok(rows)
    }

    fn search(&self, text: &str, start: usize, spans: &mut [i32]) -> i32 {
        let length = text.len() as i32;
        let input = text.as_ptr().cast();
        let capacity = spans.len() as i32;
        // Handles remain live, the subject is bounded by the IPC limit and both buffers
        // are passed with their exact sizes. Neither engine retains these pointers.
        unsafe {
            match *self {
                Self::Posix(p) => {
                    posix_search(p, input, length, start as i32, spans.as_mut_ptr(), capacity)
                }
                Self::Legacy(p) => pcre::pcre_exec(
                    p,
                    ptr::null(),
                    input,
                    length,
                    start as i32,
                    0,
                    spans.as_mut_ptr(),
                    capacity,
                ),
            }
        }
    }
}

pub(super) fn posix(pattern: &str, flags: &str, extended: bool) -> Outcome<Compiled> {
    let pattern = CString::new(pattern).map_err(|e| e.to_string())?;
    // The adapter copies the null-terminated source before returning.
    let handle = unsafe { posix_compile(pattern.as_ptr(), extended, flags.contains('i')) };
    if handle.is_null() {
        return Err("Invalid POSIX regular expression.".into());
    }
    Ok(Native::Posix(handle).compiled())
}

pub(super) fn legacy(pattern: &str, flags: &str) -> Outcome<Compiled> {
    let pattern = CString::new(pattern).map_err(|e| e.to_string())?;
    let mut error = ptr::null();
    let mut offset = 0;
    // PCRE 8.45 assigns successive low bits to CASELESS, MULTILINE, DOTALL and EXTENDED.
    let options = "imsx"
        .chars()
        .enumerate()
        .filter(|(_, c)| flags.contains(*c))
        .fold(0, |value, (bit, _)| value | (1 << bit));
    // PCRE receives valid output slots and returns a static error string on failure.
    let handle = unsafe {
        pcre::pcre_compile(
            pattern.as_ptr(),
            options,
            &mut error,
            &mut offset,
            ptr::null(),
        )
    };
    if handle.is_null() {
        let message = unsafe { CStr::from_ptr(error) }.to_string_lossy();
        return Err(format!("{message} at byte {offset}"));
    }
    Ok(Native::Legacy(handle).compiled())
}
