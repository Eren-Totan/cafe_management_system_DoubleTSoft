const jimp = require('jimp');
const path = require('path');
const fs = require('fs');

async function convert() {
    const input = path.join(__dirname, '../public/logo.jpg');
    const output = path.join(__dirname, '../public/logo.png');

    console.log(`Converting ${input} to ${output}...`);

    try {
        const image = await jimp.read(input);
        await image.writeAsync(output);
        console.log('Conversion successful!');
    } catch (err) {
        console.error('Error during conversion:', err);
        process.exit(1);
    }
}

convert();
