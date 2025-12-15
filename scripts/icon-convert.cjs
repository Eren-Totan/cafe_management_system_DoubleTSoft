const _jimp = require('jimp');
const Jimp = _jimp.Jimp || _jimp;
const path = require('path');
const fs = require('fs');

async function convert() {
    const input = path.join(__dirname, '../public/logo.jpg');
    const output = path.join(__dirname, '../public/logo.png');

    console.log(`Converting ${input} to ${output}...`);

    try {
        const image = await Jimp.read(input);
        await new Promise((resolve, reject) => {
            image.write(output, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
        console.log('Conversion successful!');
    } catch (err) {
        console.error('Error during conversion:', err);
        process.exit(1);
    }
}

convert();
