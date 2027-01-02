"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(
  path.join(__dirname, "..", "native", "android", "NativeFolderImportPlugin.java"),
  "utf8"
);

assert.match(source, /Intent\.ACTION_OPEN_DOCUMENT_TREE/, "Android must open the system folder picker.");
assert.match(source, /takePersistableUriPermission/, "The selected folder permission must be retained.");
assert.match(source, /walk\(tree, rootId, rootPrefix, found, new HashSet<String>\(\)\)/, "The selected root must be traversed recursively.");
assert.match(source, /if \(DocumentsContract\.Document\.MIME_TYPE_DIR\.equals\(mime\)\)\s*\{\s*walk\(tree, id, prefix \+ name \+ "\/", out, visited\)/, "Nested directories must also be traversed.");
assert.match(source, /name\.matches\("\(\?i\).*\\\\\.\(pdf\|epub\|txt\)\$"\)/, "Only PDF, EPUB and TXT files should be imported.");
assert.match(source, /item\.put\("relativePath", prefix \+ name\)/, "The original folder hierarchy must be retained for each file.");
assert.match(source, /if \(!visited\.add\(parentId\)\) return/, "Repeated directory IDs must not cause recursive loops.");
assert.match(source, /100L \* 1024L \* 1024L/, "The existing 100 MB per-file safety limit must remain.");
assert.match(source, /Base64OutputStream/, "Files must be streamed into Base64 without an extra raw full-size byte array.");
assert.match(source, /COLUMN_SIZE/, "Native folder metadata must include file sizes for safe adaptive batching.");
assert.match(source, /new byte\[65536\]/, "Native file reads should use a larger 64 KiB buffer.");

// Preserve provider timestamps exactly: substituting Date.now() for a missing
// Android timestamp makes the same file look new on every folder import.
const appSource = fs.readFileSync(path.join(__dirname, "..", "js", "app.js"), "utf8");
assert.match(appSource, /lastModified: Number\.isFinite\(Number\(item\.lastModified\)\) \? Number\(item\.lastModified\) : 0/);
assert.doesNotMatch(appSource, /lastModified: item\.lastModified \|\| Date\.now\(\)/);

assert.match(appSource, /const hasUnknownSize = candidates\.some\(item => !\(Number\(item\.size\) > 0\)\)/, "Unknown-size files must force conservative single-file reads even when neighboring files have known sizes.");
assert.match(appSource, /const batchSize = hasUnknownSize \? 1 : largestKnownSize > 32 \* 1024 \* 1024 \? 1 : largestKnownSize > 12 \* 1024 \* 1024 \? 2 : 3/, "Native import concurrency should adapt to known file sizes without risking large memory spikes.");
assert.match(appSource, /Promise\.all\(batchItems\.map\(async \(item\)/, "Each batch should overlap native file reads instead of reading every file sequentially.");
assert.match(appSource, /if \(readyFiles\.length\) await importBookFolder\(readyFiles, counts, true\)/, "Parsed imports should be handed to the existing bounded parser workers as a batch.");


console.log("Native Android folder import regression checks passed.");
