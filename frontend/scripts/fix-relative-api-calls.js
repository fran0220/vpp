#!/usr/bin/env node

/**
 * 批量修复相对路径API调用脚本
 * 将 fetch('/api/...') 替换为 getFullApiUrl('/api/...')
 */

const fs = require('fs');
const path = require('path');

// 需要处理的文件扩展名
const EXTENSIONS = ['.tsx', '.ts', '.js', '.jsx'];

// 相对路径API调用的正则表达式
const RELATIVE_API_PATTERN = /fetch\s*\(\s*['"`](\/api\/[^'"`]*?)['"`]/g;

// 扫描目录
function scanDirectory(dir, results = []) {
  const files = fs.readdirSync(dir);
  
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      // 跳过 node_modules 和 .next 目录
      if (!['node_modules', '.next', 'dist', 'build', 'scripts'].includes(file)) {
        scanDirectory(filePath, results);
      }
    } else if (EXTENSIONS.some(ext => file.endsWith(ext))) {
      results.push(filePath);
    }
  }
  
  return results;
}

// 修复文件中的相对路径API调用
function fixFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  let newContent = content;
  
  // 检查是否有相对路径API调用
  const matches = content.match(RELATIVE_API_PATTERN);
  if (!matches) {
    return false;
  }
  
  console.log(`🔧 修复文件: ${path.relative(process.cwd(), filePath)}`);
  
  // 检查是否已经导入了 getFullApiUrl
  const hasImport = content.includes("import('@/utils/api-helper')") || 
                   content.includes("from '@/utils/api-helper'");
  
  // 替换所有相对路径API调用
  newContent = newContent.replace(RELATIVE_API_PATTERN, (match, apiPath) => {
    console.log(`  ✏️  ${match} -> getFullApiUrl('${apiPath}')`);
    modified = true;
    
    if (hasImport) {
      return `fetch(getFullApiUrl('${apiPath}')`;
    } else {
      return `fetch((await import('@/utils/api-helper')).getFullApiUrl('${apiPath}')`;
    }
  });
  
  if (modified) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`  ✅ 已保存修改`);
  }
  
  return modified;
}

// 主函数
function main() {
  console.log('🚀 开始批量修复相对路径API调用...\n');
  
  const srcDir = path.join(__dirname, '..', 'src');
  const files = scanDirectory(srcDir);
  
  let modifiedCount = 0;
  
  for (const file of files) {
    if (fixFile(file)) {
      modifiedCount++;
    }
  }
  
  console.log(`\n📊 修复完成:`);
  console.log(`📁 扫描文件: ${files.length}`);
  console.log(`✏️  修改文件: ${modifiedCount}`);
  
  if (modifiedCount > 0) {
    console.log('\n💡 建议:');
    console.log('1. 检查修改后的文件是否正确');
    console.log('2. 运行验证脚本确认修复效果');
    console.log('3. 测试应用功能是否正常');
  } else {
    console.log('\n🎉 没有发现需要修复的相对路径API调用！');
  }
}

if (require.main === module) {
  main();
}

module.exports = { scanDirectory, fixFile };
