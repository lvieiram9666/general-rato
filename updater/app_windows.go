package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const task = "GeneralRato-Atualizar"

func ask(s string, flags uintptr) uintptr {
	text, _ := syscall.UTF16PtrFromString(s)
	title, _ := syscall.UTF16PtrFromString("General Rato | Atualizações")
	r, _, _ := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(text)), uintptr(unsafe.Pointer(title)), flags)
	return r
}
func schedule(args ...string) error {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "schtasks.exe"), args...)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	if out, e := c.CombinedOutput(); e != nil {
		return fmt.Errorf("%s %v", out, e)
	}
	return nil
}
func main() {
	path, e := os.Executable()
	if e != nil {
		return
	}
	root := filepath.Dir(path)
	if len(os.Args) == 2 && os.Args[1] == "--check" {
		check(root)
		return
	}
	if _, e := os.Stat(filepath.Join(root, "radar", "manifest.json")); e != nil {
		ask("Extraia o pacote inteiro. Deixe o Atualizador ao lado da pasta radar.", 16)
		return
	}
	if schedule("/Query", "/TN", task) == nil {
		switch ask("Atualizações automáticas já configuradas.\n\nSim: verificar agora.\nNão: remover o agendamento.\nCancelar: manter tudo como está.", 3) {
		case 6:
			ask(check(root), 64)
		case 7:
			if e := schedule("/Delete", "/TN", task, "/F"); e != nil {
				ask(e.Error(), 16)
			} else {
				ask("Agendamento removido.", 64)
			}
		}
		return
	}
	if !strings.HasPrefix(source, "https://raw.githubusercontent.com/") {
		ask("Falta vincular o repositório do projeto.", 16)
		return
	}
	if ask("Ativar a busca de atualizações de hora em hora pelo Agendador de Tarefas do Windows?\n\nFonte do código: "+source+"\n\nAtualiza apenas a pasta radar ao lado deste arquivo. A conta com acesso de escrita à fonte controla o código da extensão. Para desativar, abra este programa outra vez e escolha Não.", 4|32) != 6 {
		return
	}
	if e = schedule("/Create", "/TN", task, "/SC", "HOURLY", "/MO", "1", "/IT", "/RL", "LIMITED", "/TR", `"`+path+`" --check`); e != nil {
		ask("O Windows não criou a tarefa. "+e.Error(), 16)
		return
	}
	ask("Agendamento criado. Mantenha a pasta neste local.\n"+check(root), 64)
}
