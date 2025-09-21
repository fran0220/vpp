#!/usr/bin/env node

/**
 * API配置验证脚本
 * 检查前端代码中是否还有硬编码的API调用
 */

const fs = require('fs');
const path = require('path');

// 需要检查的文件扩展名
const EXTENSIONS = ['.tsx', '.ts', '.js', '.jsx'];

// 硬编码模式（需要避免的）
const HARDCODED_PATTERNS = [
  /fetch\s*\(\s*['"`]https?:\/\/[^'"`]+['"`]/g,  // fetch('http://...')
  /fetch\s*\(\s*['"`]ws:\/\/[^'"`]+['"`]/g,      // fetch('ws://...')
  /fetch\s*\(\s*['"`]\/api\/[^'"`]*['"`]/g,     // fetch('/api/...')
  /new\s+WebSocket\s*\(\s*['"`]ws:\/\/[^'"`]+['"`]/g, // new WebSocket('ws://...')
];

// 正确的模式（应该使用的）
const CORRECT_PATTERNS = [
  /getFullApiUrl\s*\(/g,                        // getFullApiUrl()
  /createApiUrl\s*\(/g,                         // createApiUrl()
  /apiRequest\s*\(/g,                           // apiRequest()
  /apiFetch\s*\(/g,                             // apiFetch()
  /process\.env\.NEXT_PUBLIC_API_BASE_URL/g,    // 环境变量
  /process\.env\.NEXT_PUBLIC_WS_URL/g,          // WebSocket环境变量
];

// 扫描目录
function scanDirectory(dir, results = []) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // 跳过 node_modules 和 .next 目录
      if (!['node_modules', '.next', 'dist', 'build'].includes(file)) {
        scanDirectory(filePath, results);
      }
    } else if (EXTENSIONS.some(ext => file.endsWith(ext))) {
      results.push(filePath);
    }
  }
  
  return results;
}

// 检查文件内容
function checkFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const issues = [];
  const goodPractices = [];
  
  // 检查硬编码模式
  for (const pattern of HARDCODED_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      issues.push({
        type: 'hardcoded',
        pattern: pattern.toString(),
        matches: matches,
        lines: getLineNumbers(content, matches)
      });
    }
  }
  
  // 检查正确的模式
  for (const pattern of CORRECT_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      goodPractices.push({
        type: 'correct',
        pattern: pattern.toString(),
        count: matches.length
      });
    }
  }
  
  return { issues, goodPractices };
}

// 获取匹配内容的行号
function getLineNumbers(content, matches) {
  const lines = content.split('\n');
  const lineNumbers = [];
  
  for (const match of matches) {
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(match)) {
        lineNumbers.push(i + 1);
      }
    }
  }
  
  return lineNumbers;
}

// 主函数
function main() {
  console.log('🔍 开始验证API配置...\n');
  
  const srcDir = path.join(__dirname, '..', 'src');
  const files = scanDirectory(srcDir);
  
  let totalIssues = 0;
  let totalGoodPractices = 0;
  const problemFiles = [];
  
  console.log(`📁 扫描 ${files.length} 个文件...\n`);
  
  for (const file of files) {
    const relativePath = path.relative(path.join(__dirname, '..'), file);
    const result = checkFile(file);
    
    if (result.issues.length > 0) {
      problemFiles.push({
        file: relativePath,
        issues: result.issues
      });
      totalIssues += result.issues.length;
    }
    
    totalGoodPractices += result.goodPractices.reduce((sum, gp) => sum + gp.count, 0);
  }
  
  // 输出结果
  console.log('📊 验证结果:');
  console.log(`✅ 正确的API调用: ${totalGoodPractices}`);
  console.log(`❌ 需要修复的问题: ${totalIssues}\n`);
  
  if (problemFiles.length > 0) {
    console.log('🚨 发现问题的文件:');
    for (const { file, issues } of problemFiles) {
      console.log(`\n📄 ${file}:`);
      for (const issue of issues) {
        console.log(`  ❌ ${issue.type}: ${issue.matches.join(', ')}`);
        if (issue.lines.length > 0) {
          console.log(`     行号: ${issue.lines.join(', ')}`);
        }
      }
    }
    
    console.log('\n💡 修复建议:');
    console.log('1. 将硬编码的URL替换为 getFullApiUrl() 函数调用');
    console.log('2. 确保所有API调用都使用环境变量配置');
    console.log('3. 使用 /api/... 相对路径时，改为使用完整的API URL配置');
    
    process.exit(1);
  } else {
    console.log('🎉 所有API调用都正确使用了环境变量配置！');
    process.exit(0);
  }
}

if (require.main === module) {
  main();
}

module.exports = { scanDirectory, checkFile };
