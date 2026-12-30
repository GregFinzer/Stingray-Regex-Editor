package main

import (
	"bufio"
	"encoding/base64"
	"encoding/json"
	"os"
	"regexp"
	"strings"
)

func decode(s string) string {
	b, _ := base64.StdEncoding.DecodeString(s)
	return string(b)
}
func main() {
	input := bufio.NewScanner(os.Stdin)
	input.Buffer(nil, 64<<20)
	input.Scan()
	flags := input.Text()
	input.Scan()
	pattern := decode(input.Text())
	options := strings.ReplaceAll(flags, "L", "")
	if options != "" {
		pattern = "(?" + options + ")" + pattern
	}
	re, err := regexp.Compile(pattern)
	out := json.NewEncoder(os.Stdout)
	if err != nil {
		out.Encode(err.Error())
		return
	}
	out.Encode(re.SubexpNames())
	limit := 10001
	if strings.Contains(flags, "L") {
		limit = 1
	}
	for input.Scan() {
		text := decode(input.Text())
		offsets := make([]int, len(text)+1)
		pos := 0
		for i, r := range text {
			offsets[i] = pos
			pos++
			if r > 65535 {
				pos++
			}
		}
		offsets[len(text)] = pos
		rows := [][][]int{}
		for _, indices := range re.FindAllStringSubmatchIndex(text, limit) {
			groups := make([][]int, len(indices)/2)
			for i := 0; i < len(indices); i += 2 {
				if indices[i] >= 0 {
					groups[i/2] = []int{offsets[indices[i]], offsets[indices[i+1]]}
				}
			}
			rows = append(rows, groups)
		}
		out.Encode(rows)
	}
}
