import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const tokenPattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60|[A-Za-z_$][\w$]*|[^\s]/g;

export function tokensOf(code) {
  return (code.match(tokenPattern) ?? []).filter(
    (token) => !token.startsWith('//') && !token.startsWith('/*'),
  );
}

function quoted(token) {
  return token?.startsWith("'") || token?.startsWith('"');
}

function closingBrace(tokens, start) {
  const end = tokens.indexOf('}', start + 1);
  return end === -1 ? start : end;
}

function moduleSpecifier(tokens, index) {
  const keyword = tokens[index];
  let head = index + 1;
  if (keyword === 'import') {
    if (quoted(tokens[head])) return tokens[head];
    if (tokens[head] === '(') {
      return quoted(tokens[head + 1]) && [')', ','].includes(tokens[head + 2])
        ? tokens[head + 1]
        : null;
    }
    if (tokens[head] === '.') return undefined;
    if (/^[A-Za-z_$]/.test(tokens[head] ?? '')) {
      head += tokens[head + 1] === ',' ? 2 : 1;
    }
  }
  if (tokens[head] === '{') head = closingBrace(tokens, head) + 1;
  if (tokens[head] === '*') head += tokens[head + 1] === 'as' ? 3 : 1;
  if (tokens[head] === 'from' && quoted(tokens[head + 1])) return tokens[head + 1];
  return undefined;
}

function featureOf(file) {
  return /^features\/([^/]+)(?:\/|$)/.exec(file)?.[1];
}

function featureApi(file) {
  return /^features\/[^/]+\/api(?:\/|$)/.test(file);
}

function sharedApi(file) {
  return /^shared\/api(?:\/|$)/.test(file);
}

function importProblem(source, specifier, dependencies) {
  const apiModule = featureApi(source) || sharedApi(source);
  if (!specifier.startsWith('.') && !specifier.startsWith('/')) {
    const packageName = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
    if (!dependencies.has(packageName)) return 'Import nằm ngoài src hoặc chưa khai báo trong package.json';
    if (packageName === 'axios' && !apiModule) return 'Chỉ module API được dùng HTTP client';
    return undefined;
  }

  if (specifier.startsWith('/') && !specifier.startsWith('/src/')) {
    return 'Import nằm ngoài src';
  }
  const path = specifier.split(/[?#]/, 1)[0];
  const target = posix.normalize(
    path.startsWith('/') ? path.slice('/src/'.length) : posix.join(posix.dirname(source), path),
  );
  if (target === '..' || target.startsWith('../') || target.startsWith('/')) {
    return 'Import nằm ngoài src';
  }

  const sourceFeature = featureOf(source);
  const targetFeature = featureOf(target);
  if (source.startsWith('shared/') && (targetFeature || target.startsWith('app/'))) {
    return 'shared không được import app hoặc feature';
  }
  if (sourceFeature && target.startsWith('app/')) return 'Feature không được import app';
  if (featureApi(target) && sourceFeature !== targetFeature) {
    return 'Chỉ feature sở hữu được import module API của feature';
  }
  if (targetFeature && targetFeature !== sourceFeature) {
    const entry = 'features/' + targetFeature + '/index.js';
    if (target !== entry) return 'Import feature khác phải qua index.js';
  }
  if (sharedApi(target) && !featureApi(source)) {
    return 'Chỉ module API của feature được import shared/api';
  }
  return undefined;
}

// Kiểm tra cú pháp import thông thường, không phân tích biểu thức trong template literal.
export function checkSource(source, code, dependencies = new Set()) {
  const tokens = tokensOf(code);
  const problems = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token === 'fetch' && tokens[index + 1] === '(' && !featureApi(source) && !sharedApi(source)) {
      problems.push(source + ': chỉ module API được gọi fetch');
    }
    if (!['import', 'export'].includes(token) || tokens[index - 1] === '.') continue;
    const specifier = moduleSpecifier(tokens, index);
    if (specifier === null) {
      problems.push(source + ': import() cần một đường dẫn chuỗi cố định');
    } else if (specifier !== undefined) {
      const value = specifier.slice(1, -1);
      const problem = value.includes('\\')
        ? 'Đường dẫn import không được chứa ký tự escape'
        : importProblem(source, value, dependencies);
      if (problem) problems.push(source + ' -> ' + value + ': ' + problem);
    }
  }
  return problems;
}

function filesIn(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

function checkProject(root) {
  const src = join(root, 'src');
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const dependencies = new Set([
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.devDependencies ?? {}),
  ]);
  const sourceFiles = filesIn(src);
  const tsFiles = [...sourceFiles, ...filesIn(join(root, 'tests')), ...filesIn(join(root, 'tools'))]
    .filter((file) => /\.(?:[cm]?ts|tsx)$/.test(file));
  const tsConfigs = readdirSync(root).filter((file) => /^tsconfig(?:\.[^.]+)*\.json$/.test(file));
  const problems = [...tsFiles.map((file) => relative(root, file)), ...tsConfigs]
    .map((file) => file + ': frontend dùng JavaScript');
  const modules = sourceFiles.filter((file) => /\.(?:[cm]?js|jsx)$/.test(file));
  for (const file of modules) {
    const source = relative(src, file).replaceAll('\\', '/');
    problems.push(...checkSource(source, readFileSync(file, 'utf8'), dependencies));
  }
  return { modules: modules.length, problems };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { modules, problems } = checkProject(fileURLToPath(new URL('../', import.meta.url)));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else {
    console.info('Kiểm tra kiến trúc đạt (' + modules + ' module JavaScript).');
  }
}
