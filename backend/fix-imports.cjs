
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

let updated = 0;

function fixFile(file) {
    const original = fs.readFileSync(file, "utf8");
    const source = ts.createSourceFile(
        file,
        original,
        ts.ScriptTarget.Latest,
        true
    );

    const edits = [];

    function fixImport(node) {
        if (!node || !ts.isStringLiteralLike(node)) return;

        const spec = node.text;

        if (!spec.startsWith("./") && !spec.startsWith("../")) {
            return;
        }

        const target = path.resolve(path.dirname(file), spec);
        let replacement;

        if (fs.existsSync(target + ".ts")) {
            replacement = spec + ".js";
        } else if (
            fs.existsSync(path.join(target, "index.ts"))
        ) {
            replacement = spec.replace(/\/$/, "") + "/index.js";
        }

        if (replacement) {
            edits.push({
                start: node.getStart(source) + 1,
                end: node.getEnd() - 1,
                replacement
            });
        }
    }

    function visit(node) {
        if (
            ts.isImportDeclaration(node) ||
            ts.isExportDeclaration(node)
        ) {
            fixImport(node.moduleSpecifier);
        }

        if (
            ts.isCallExpression(node) &&
            node.expression.kind === ts.SyntaxKind.ImportKeyword
        ) {
            fixImport(node.arguments[0]);
        }

        ts.forEachChild(node, visit);
    }

    visit(source);

    let result = original;

    edits.sort((a, b) => b.start - a.start);

    for (const edit of edits) {
        result =
            result.slice(0, edit.start) +
            edit.replacement +
            result.slice(edit.end);
    }

    if (result !== original) {
        fs.writeFileSync(file, result);
        console.log("Fixed:", file);
        updated++;
    }
}

function walk(dir) {
    if (!fs.existsSync(dir)) return;

    for (const entry of fs.readdirSync(dir, {
        withFileTypes: true
    })) {
        const full = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            walk(full);
        } else if (
            entry.name.endsWith(".ts") &&
            !entry.name.endsWith(".d.ts")
        ) {
            fixFile(full);
        }
    }
}

walk(path.join(__dirname, "src"));
walk(path.join(__dirname, "api"));

console.log("\nTotal files updated:", updated);
console.log("Import fix completed.");
