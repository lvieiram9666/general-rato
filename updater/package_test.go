package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestRelease(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "radar")
	os.Mkdir(dir, 0700)
	for _, f := range files {
		raw, e := os.ReadFile("../radar/" + f)
		if e != nil {
			t.Fatal(e)
		}
		if f == "manifest.json" {
			raw = []byte(strings.Replace(string(raw), "2.4", "2.3", 1))
		}
		if e = os.WriteFile(filepath.Join(dir, f), raw, 0600); e != nil {
			t.Fatal(e)
		}
	}
	raw, e := os.ReadFile("../general-rato/release.json")
	if e != nil {
		t.Fatal(e)
	}
	if _, e = update(root, raw); e != nil {
		t.Fatal(e)
	}
	for _, f := range files {
		want, _ := os.ReadFile("../radar/" + f)
		got, _ := os.ReadFile(filepath.Join(dir, f))
		if string(want) != string(got) {
			t.Fatal(f)
		}
	}
}
