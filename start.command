#!/bin/zsh
cd "$(dirname "$0")"
open "http://127.0.0.1:3456" &
node server.js
