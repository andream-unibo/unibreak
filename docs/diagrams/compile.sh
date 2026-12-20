#!/bin/bash

# Formato di output predefinito (puoi cambiarlo in pdf, jpg, svg, ecc.)
FORMATO="${1:-png}"

# Controlla che graphviz (comando dot) sia installato
if ! command -v dot &> /dev/null; then
    echo "Errore: il comando 'dot' (Graphviz) non è installato."
    exit 1
fi

# Evita errori se non ci sono file .dot nella cartella
shopt -s nullglob
files=(*.dot)

if [ ${#files[@]} -eq 0 ]; then
    echo "Nessun file .dot trovato nella cartella corrente."
    exit 0
fi

# Compila ogni file .dot
for file in "${files[@]}"; do
    output="${file%.dot}.${FORMATO}"
    echo "Compilo: $file -> $output"
    dot -T"$FORMATO" "$file" -o "$output"
done

echo "Fatto! Compilati ${#files[@]} file in formato .$FORMATO."
