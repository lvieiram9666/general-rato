package main

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestUpgrade(t *testing.T) {
	root := t.TempDir()
	dir := filepath.Join(root, "radar")
	os.Mkdir(dir, 0700)
	pkg := Package{"2.6", map[string]string{}, map[string]string{}}
	for _, f := range files {
		b, e := os.ReadFile("../radar/" + f)
		if e != nil {
			t.Fatal(e)
		}
		os.WriteFile(filepath.Join(dir, f), b, 0600)
		pkg.Files[f] = string(b)
	}
	pkg.Files["manifest.json"] = strings.Replace(pkg.Files["manifest.json"], "2.5", "2.6", 1)
	payload := func() []byte {
		for _, f := range files {
			pkg.Hashes[f] = fmt.Sprintf("%x", sha256.Sum256([]byte(pkg.Files[f])))
		}
		b, _ := json.Marshal(pkg)
		return b
	}
	raw := payload()
	if _, e := update(root, raw); e != nil {
		t.Fatal(e)
	}
	if _, e := os.Stat(filepath.Join(root, "backup", "2.5", "manifest.json")); e != nil {
		t.Fatal(e)
	}
	if m, e := update(root, raw); e != nil || !strings.Contains(m, "mantida") {
		t.Fatal(m, e)
	}
	pkg.Files["worker.js"] = "modified"
	raw, _ = json.Marshal(pkg)
	if _, e := update(root, raw); e == nil {
		t.Fatal("checksum")
	}
	pkg.Files["manifest.json"] = strings.Replace(pkg.Files["manifest.json"], "storage", "tabs", 1)
	if _, e := update(root, payload()); e == nil {
		t.Fatal("permissions")
	}
	if version("2.10") <= version("2.9") {
		t.Fatal("version")
	}
}
