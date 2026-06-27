const fs = require('fs');

function fixFile(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/math="([^"]+)"/g, (match, p1) => {
    // Escape single backslashes properly
    const fixed = p1.replace(/\\/g, '\\\\').replace(/\\\\\\\\/g, '\\\\');
    return `math="${fixed}"`;
  });
  fs.writeFileSync(file, content);
}

fixFile('src/components/TheoryModule.jsx');
fixFile('src/components/SimplexVisualizer.jsx');
