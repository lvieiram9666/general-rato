package main

import (
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"time"
)

var source string
var files = []string{"scan.js", "engine.js", "filters.js", "auto.js", "painel.js", "painel.html", "worker.js", "manifest.json"}

type Package struct {
	Version string
	Files   map[string]string
	Hashes  map[string]string
}

var pattern = regexp.MustCompile("^[0-9]{1,5}([.][0-9]{1,5}){1,3}$")

func version(s string) uint64 {
	if !pattern.MatchString(s) {
		return 0
	}
	var v uint64
	for i, t := range strings.Split(s, ".") {
		n, _ := strconv.Atoi(t)
		if n > 65535 || (len(t) > 1 && t[0] == '0') {
			return 0
		}
		v |= uint64(n) << (48 - i*16)
	}
	return v
}
func manifest(raw []byte) (string, map[string]any, error) {
	var m map[string]any
	if err := json.Unmarshal(raw, &m); err != nil {
		return "", nil, err
	}
	v, _ := m["version"].(string)
	if version(v) == 0 || m["name"] != "General Rato • Exército das Ofertas" {
		return "", nil, fmt.Errorf("Pasta incorreta ou versão inválida")
	}
	delete(m, "version")
	return v, m, nil
}
func get() ([]byte, error) {
	if !regexp.MustCompile("^https://raw[.]githubusercontent[.]com/lvieiram9666/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/general-rato/release[.]json$").MatchString(source) {
		return nil, fmt.Errorf("Fonte não configurada")
	}
	client := http.Client{Timeout: 25 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	res, err := client.Get(source)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, fmt.Errorf("Fonte retornou HTTP %d", res.StatusCode)
	}
	return io.ReadAll(io.LimitReader(res.Body, 2<<20))
}
func write(path string, data []byte) error {
	f, e := os.CreateTemp(filepath.Dir(path), "gr-*.tmp")
	if e != nil {
		return e
	}
	name := f.Name()
	defer os.Remove(name)
	_, e = f.Write(data)
	ce := f.Close()
	if e != nil {
		return e
	}
	if ce != nil {
		return ce
	}
	return os.Rename(name, path)
}
func update(root string, raw []byte) (string, error) {
	var pkg Package
	if err := json.Unmarshal(raw, &pkg); err != nil {
		return "", err
	}
	dir := filepath.Join(root, "radar")
	old := map[string][]byte{}
	for _, f := range files {
		path := filepath.Join(dir, f)
		st, e := os.Lstat(path)
		if e != nil || !st.Mode().IsRegular() {
			return "", fmt.Errorf("Arquivo local inválido: %s", f)
		}
		b, e := os.ReadFile(path)
		if e != nil {
			return "", e
		}
		old[f] = b
		if len(pkg.Files[f]) == 0 || fmt.Sprintf("%x", sha256.Sum256([]byte(pkg.Files[f]))) != pkg.Hashes[f] {
			return "", fmt.Errorf("Integridade inválida: %s", f)
		}
	}
	before, m, e := manifest(old["manifest.json"])
	if e != nil {
		return "", e
	}
	after, n, e := manifest([]byte(pkg.Files["manifest.json"]))
	if e != nil {
		return "", e
	}
	if after != pkg.Version || len(pkg.Files) != len(files) || !reflect.DeepEqual(m, n) {
		return "", fmt.Errorf("O pacote altera permissões ou estrutura. Atualização recusada")
	}
	if version(after) <= version(before) {
		return "Versão local " + before + " mantida.", nil
	}
	backup := filepath.Join(root, "backup", before)
	if e = os.MkdirAll(backup, 0700); e != nil {
		return "", e
	}
	for _, f := range files {
		if e = write(filepath.Join(backup, f), old[f]); e != nil {
			return "", e
		}
	}
	for i, f := range files {
		if e = write(filepath.Join(dir, f), []byte(pkg.Files[f])); e != nil {
			for j := i - 1; j >= 0; j-- {
				if err := write(filepath.Join(dir, files[j]), old[files[j]]); err != nil {
					return "", fmt.Errorf("Restaurar a cópia em %s", backup)
				}
			}
			return "", e
		}
	}
	return "Versão " + after + " instalada.", nil
}
func check(root string) string {
	data, e := get()
	var status string
	if e == nil {
		status, e = update(root, data)
	}
	if e != nil {
		status = "Sem atualização. " + e.Error()
	}
	_ = write(filepath.Join(root, "atualizacao.txt"), []byte(time.Now().Format(time.RFC3339)+"  "+status))
	return status
}
