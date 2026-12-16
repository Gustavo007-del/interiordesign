const sharp = require(process.argv[2]);
const source = 'blender/scans/fabric_pattern_07/diffuse.jpg';
(async () => {
  const fine = await sharp(source).greyscale().raw().toBuffer({resolveWithObject:true});
  const low = await sharp(source).greyscale().blur(4).raw().toBuffer();
  const pixels = Buffer.alloc(fine.data.length);
  for(let i=0;i<pixels.length;i++) pixels[i]=Math.max(158,Math.min(249,216+0.32*(fine.data[i]-low[i])));
  await sharp(pixels,{raw:{width:fine.info.width,height:fine.info.height,channels:1}}).jpeg({quality:95}).toFile('blender/scans/fabric_pattern_07/undyed.jpg');
})();
