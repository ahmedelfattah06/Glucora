const Jimp = require('jimp');
const path = require('path');
const files = ['favicon.jpg','icon.jpg','splash-icon.jpg'];
(async () => {
  for (const f of files) {
    const inPath = path.join(__dirname,'..','assets','images',f);
    const outPath = inPath.replace(/\.jpg$/i, '.png');
    try {
      const img = await Jimp.read(inPath);
      await img.writeAsync(outPath);
      console.log('Converted', inPath, '->', outPath);
    } catch (e) {
      console.error('Failed to convert', inPath, e.message);
      process.exitCode = 1;
    }
  }
})();
