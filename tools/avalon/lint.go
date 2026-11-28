package main

// lint checks site/data/samples.json, the starter sentences shown on first visit:
//
//	[ { "id": "s001", "en": "…", "ja": "…", "level": "A1", "focus": ["there-is"] } ]
//
// en is the English sentence, ja its Japanese translation.
//
// focus lists grammar-pattern ids (site/js/engine/patterns.js) the sentence is meant
// to show; they're checked for shape only, since the catalog lives in JS.

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"regexp"
	"unicode"
)

type sample struct {
	ID    string   `json:"id"`
	EN    string   `json:"en"`
	JA    string   `json:"ja"`
	Level string   `json:"level"`
	Focus []string `json:"focus,omitempty"`
}

var (
	idRe      = regexp.MustCompile(`^s\d{3}$`)
	patternRe = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)
	levels    = map[string]bool{"A1": true, "A2": true, "B1": true, "B2": true, "C1": true, "C2": true}
)

func hasJapanese(s string) bool {
	for _, r := range s {
		if unicode.In(r, unicode.Hiragana, unicode.Katakana, unicode.Han) {
			return true
		}
	}
	return false
}

// isEnglish: some Latin letters and no Japanese.
func isEnglish(s string) bool {
	latin := false
	for _, r := range s {
		if unicode.Is(unicode.Latin, r) {
			latin = true
		}
	}
	return latin && !hasJapanese(s)
}

func lintSamples(file string) error {
	raw, err := os.ReadFile(file)
	if err != nil {
		return err
	}
	var list []sample
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&list); err != nil {
		return fmt.Errorf("%s: %w", file, err)
	}
	errs := 0
	report := func(i int, format string, a ...any) {
		errs++
		fmt.Printf("error: %s[%d]: %s\n", file, i, fmt.Sprintf(format, a...))
	}
	seen := map[string]bool{}
	for i, s := range list {
		switch {
		case !idRe.MatchString(s.ID):
			report(i, "id %q must look like s001", s.ID)
		case seen[s.ID]:
			report(i, "duplicate id %q", s.ID)
		}
		seen[s.ID] = true
		if !isEnglish(s.EN) {
			report(i, "%s: en must be an English sentence", s.ID)
		}
		if !hasJapanese(s.JA) {
			report(i, "%s: ja (the translation) has no Japanese text", s.ID)
		}
		if !levels[s.Level] {
			report(i, "%s: level %q must be A1…C2", s.ID, s.Level)
		}
		for _, f := range s.Focus {
			if !patternRe.MatchString(f) {
				report(i, "%s: focus %q is not a pattern id", s.ID, f)
			}
		}
	}
	if errs > 0 {
		return fmt.Errorf("%d problem(s) in %s", errs, file)
	}
	fmt.Printf("lint: %d samples OK\n", len(list))
	return nil
}
