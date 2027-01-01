// Spreadsheet applications may execute untrusted formula-looking cells. Preserve them as text.
export function csvCell(value:unknown){let s=String(value??"");if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
export function csv(rows:unknown[][]){return "\uFEFF"+rows.map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n"}
