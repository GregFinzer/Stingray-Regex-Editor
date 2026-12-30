// std::regex supplies portable POSIX basic and extended grammars, including Windows.
#include <regex>
#include <memory>
#include <cstring>

extern "C" void* posix_compile(const char* pattern, bool extended, bool ignore_case) noexcept {
    try {
        auto flags = extended ? std::regex::extended : std::regex::basic;
        if (ignore_case) flags |= std::regex::icase;
        return new std::regex(pattern, flags);
    } catch (...) {
        return nullptr;
    }
}

extern "C" void posix_release(void* pattern) noexcept {
    delete static_cast<std::regex*>(pattern);
}

extern "C" int posix_search(void* pattern, const char* text, int length, int start,
                            int* spans, int capacity) noexcept {
    try {
        std::cmatch m;
        auto flags = start ? std::regex_constants::match_prev_avail : std::regex_constants::match_default;
        if (!std::regex_search(text + start, text + length, m, *static_cast<std::regex*>(pattern), flags))
            return -1;
        if (m.size() * 2 > static_cast<size_t>(capacity)) return -2;
        for (size_t i = 0; i < m.size(); ++i) {
            spans[2*i] = m[i].matched ? m[i].first - text : -1;
            spans[2*i+1] = m[i].matched ? m[i].second - text : -1;
        }
        return static_cast<int>(m.size());
    } catch (...) {
        return -2;
    }
}
