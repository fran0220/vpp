#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// 需要修复的CSS文件列表
const cssFiles = [
  'src/styles/components/charts.css',
  'src/styles/components/feedback.css',
  'src/styles/utilities/design-tokens.css',
  'src/styles/utilities/animations.css',
  'src/styles/utilities/spacing.css',
  'src/styles/utilities/typography.css'
];

function fixCssFile(filePath) {
  try {
    const fullPath = path.join(__dirname, filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`⚠️  文件不存在: ${filePath}`);
      return false;
    }

    let content = fs.readFileSync(fullPath, 'utf8');
    
    // 检查是否已经包含 @layer components
    if (content.includes('@layer components')) {
      console.log(`✅ 文件已修复: ${filePath}`);
      return false;
    }

    // 查找第一个CSS规则的位置
    const firstRuleMatch = content.match(/^([^{}]*?)(\.[a-zA-Z-_][a-zA-Z0-9-_]*\s*{)/m);
    
    if (!firstRuleMatch) {
      console.log(`⚠️  未找到CSS规则: ${filePath}`);
      return false;
    }

    const beforeFirstRule = firstRuleMatch[1];
    const restOfContent = content.substring(beforeFirstRule.length);

    // 构建新内容
    const newContent = beforeFirstRule + '\n@layer components {\n' + 
      restOfContent.split('\n').map(line => {
        // 跳过空行和注释行的缩进
        if (line.trim() === '' || line.trim().startsWith('/*') || line.trim().startsWith('*') || line.trim().startsWith('*/')) {
          return line;
        }
        // 跳过已经在 @media 查询中的行
        if (line.includes('@media')) {
          return line;
        }
        // 为其他行添加缩进
        return line.length > 0 ? '  ' + line : line;
      }).join('\n') + '\n}';

    // 写入文件
    fs.writeFileSync(fullPath, newContent, 'utf8');
    console.log(`✅ 修复完成: ${filePath}`);
    return true;
    
  } catch (error) {
    console.error(`❌ 修复失败 ${filePath}:`, error.message);
    return false;
  }
}

function main() {
  console.log('🚀 开始修复CSS文件的@layer包装...\n');
  
  let fixedCount = 0;
  
  for (const file of cssFiles) {
    if (fixCssFile(file)) {
      fixedCount++;
    }
  }
  
  console.log(`\n📊 修复完成:`);
  console.log(`📁 处理文件: ${cssFiles.length}`);
  console.log(`✏️  修复文件: ${fixedCount}`);
  
  if (fixedCount > 0) {
    console.log('\n💡 建议:');
    console.log('1. 检查修复后的文件是否正确');
    console.log('2. 重新启动开发服务器');
    console.log('3. 测试样式是否正常工作');
  }
}

if (require.main === module) {
  main();
}

module.exports = { fixCssFile };
