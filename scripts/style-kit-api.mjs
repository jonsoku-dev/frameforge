import {lstatSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import ts from 'typescript';

function bindings(parameter) {
  return parameter && ts.isObjectBindingPattern(parameter.name) ? parameter.name.elements : [];
}

function defaultFor(name, parameter) {
  return bindings(parameter).find(binding => (binding.propertyName ?? binding.name).getText() === name)?.initializer?.getText();
}

function declaringParameter(property) {
  for (let node = property.declarations?.[0]; node; node = node.parent) {
    if (ts.isParameter(node)) return node;
  }
}

// Generate display data at build time so style lookup also works before npm ci.
export function buildStyleKitApi(engine) {
  const root = join(engine, 'styles');
  const kits = readdirSync(root, {withFileTypes: true})
    .filter(entry => entry.isDirectory() && /^[a-z]+(?:-[a-z]+)*$/.test(entry.name))
    .map(({name}) => name).sort().map(name => [name, join(root, name, 'kit.tsx')]);
  for (const [, file] of kits) {
    if (!lstatSync(file).isFile()) throw new Error(`Expected a regular style kit file: ${file}`);
  }
  const config = ts.findConfigFile(engine, ts.sys.fileExists);
  const options = ts.getParsedCommandLineOfConfigFile(config, {}, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: diagnostic => { throw new Error(String(diagnostic.messageText)); },
  }).options;
  const program = ts.createProgram(kits.map(([, file]) => file), options);
  const checker = program.getTypeChecker();
  const typeText = type => checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation);
  const data = Object.fromEntries(kits.map(([id, file]) => {
    const source = program.getSourceFile(file);
    const exports = checker.getExportsOfModule(checker.getSymbolAtLocation(source));
    return [id, Object.fromEntries(exports.map(symbol => {
      const declaration = symbol.valueDeclaration;
      const name = symbol.getName();
      const description = ts.displayPartsToString(symbol.getDocumentationComment(checker));
      if (!description || description.includes('\n')) throw new Error(`${id}/${name} needs a one-line JSDoc description.`);
      const example = ts.displayPartsToString(symbol.getJsDocTags(checker).find(tag => tag.name === 'example')?.text ?? []);
      if (!example) throw new Error(`${id}/${name} needs a working @example expression.`);
      if (declaration && ts.isFunctionDeclaration(declaration) && declaration.parameters.length === 1 && ts.isObjectBindingPattern(declaration.parameters[0].name)) {
        const parameter = declaration.parameters[0];
        const inheritedDefaults = bindings(parameter).some(binding => binding.dotDotDotToken);
        const args = checker.getPropertiesOfType(checker.getTypeAtLocation(parameter)).map(property => {
          const argName = property.getName();
          const optional = !!(property.flags & ts.SymbolFlags.Optional);
          const annotation = property.declarations?.[0]?.type;
          const declared = annotation?.getText();
          const resolved = annotation ? checker.getTypeFromTypeNode(annotation) : checker.getTypeOfSymbolAtLocation(property, parameter);
          const type = declared && !/\b(?:keyof|typeof)\b/.test(declared) ? declared
            : resolved.isUnion() ? resolved.types.map(typeText).join(' | ') : typeText(resolved);
          const value = defaultFor(argName, parameter) ?? (inheritedDefaults ? defaultFor(argName, declaringParameter(property)) : undefined);
          return {name: argName, type, optional, ...(optional ? {default: value ?? 'undefined'} : {})};
        });
        const returns = typeText(checker.getReturnTypeOfSignature(checker.getSignatureFromDeclaration(declaration)));
        const call = /^[A-Z]/.test(name) ? 'jsx' : 'object';
        return [name, {description, call, example, returns, args}];
      }
      if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer && ts.isObjectLiteralExpression(declaration.initializer)) {
        return [name, {description, call: 'property', example, args: [], properties: checker.getPropertiesOfType(checker.getTypeAtLocation(declaration)).map(property => property.getName())}];
      }
      throw new Error(`Unsupported style kit export: ${id}/${name}`);
    }))];
  }));
  return JSON.stringify(data, null, 2) + '\n';
}
