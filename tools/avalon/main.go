// avalon: maintenance tool for the Avalon static site.
//
//	avalon lint [file]   check the sample sentences (exit 1 on errors)
//
// file defaults to site/data/samples.json. The vendored language model
// (site/js/vendor/wink.js) is rebuilt by tools/wink/bundle.sh, which needs npm.
package main

import (
	"fmt"
	"os"
)

const defaultSamples = "site/data/samples.json"

func usage() {
	fmt.Fprintln(os.Stderr, `usage:
  avalon lint [samples.json]`)
	os.Exit(2)
}

func arg(args []string, i int, fallback string) string {
	if len(args) > i {
		return args[i]
	}
	return fallback
}

func die(err error) {
	fmt.Fprintln(os.Stderr, "error:", err)
	os.Exit(1)
}

func main() {
	if len(os.Args) < 2 {
		usage()
	}
	cmd, args := os.Args[1], os.Args[2:]
	switch cmd {
	case "lint":
		if err := lintSamples(arg(args, 0, defaultSamples)); err != nil {
			die(err)
		}
	default:
		usage()
	}
}
