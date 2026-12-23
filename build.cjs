'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const read = file => fs.readFileSync(path.join(__dirname, 'src', file), 'utf8').replace(/\r\n/g, '\n')
const modules = ['ops', 'support', 'editorial', 'model', 'engine', 'ask', 'app']
const script = modules.map(name => read(name + '.js')).join('\n;\n').replace(/<\/script/gi, '<\\/script')
const hash = createHash('sha256').update(script).digest('base64')
const html = read('index.html')
  .replace('/*STYLE*/', () => read('style.css'))
  .replace('/*SCRIPT*/', () => script)
  .replace('__SCRIPT_INTEGRITY__', () => 'sha256-' + hash)

fs.mkdirSync(path.join(__dirname, 'docs'), { recursive: true })
for (const file of ['Daybook.html', 'docs/index.html']) {
  fs.writeFileSync(path.join(__dirname, file), html)
}
