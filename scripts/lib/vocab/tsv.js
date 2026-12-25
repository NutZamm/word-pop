export function visitDelimitedRows(text, delimiter, visitor) {
  let row = [];
  let field = "";
  let quoted = false;
  let sawContent = false;
  let recordNumber = 0;

  function finishField() {
    row.push(field);
    field = "";
  }

  function finishRow() {
    finishField();
    const isBlank = row.length === 1 && row[0] === "";
    if (!isBlank) {
      visitor(row, recordNumber);
      recordNumber += 1;
    }
    row = [];
    sawContent = false;
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      sawContent = true;
    } else if (character === delimiter && !quoted) {
      finishField();
      sawContent = true;
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      finishRow();
    } else {
      field += character;
      sawContent = true;
    }
  }

  if (sawContent || field.length || row.length) finishRow();
  return recordNumber;
}

export function parseTable(text, delimiter) {
  let headers = [];
  const rows = [];
  visitDelimitedRows(text, delimiter, (values, recordNumber) => {
    if (recordNumber === 0) {
      headers = values.map((value) => value.trim());
      return;
    }
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] == null ? "" : values[index];
    });
    rows.push(record);
  });
  return { headers, rows };
}
