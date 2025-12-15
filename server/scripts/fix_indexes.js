import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Table from '../models/Table.js';

dotenv.config({ path: '../.env' });

const fixIndexes = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cafe-management-system');
        console.log('Connected to DB.');

        const collection = mongoose.connection.collection('tables');

        // Mevcut indeksleri listele
        const indexes = await collection.indexes();
        console.log('Existing Indexes:', indexes);

        // 'name_1' indeksini bul ve sil (Global unique olan)
        const globalIndex = indexes.find(idx => idx.name === 'name_1');
        if (globalIndex) {
            console.log('Dropping global index on "name"...');
            await collection.dropIndex('name_1');
            console.log('Global index dropped.');
        } else {
            console.log('Global index "name_1" not found (maybe already dropped).');
        }

        // Yeni compound index oluştur (Schema'da tanımlı ama manuel tetikleyelim)
        console.log('Creating new compound index: { name: 1, cafe: 1 }');
        await collection.createIndex({ name: 1, cafe: 1 }, { unique: true });

        console.log('Index migration complete.');
        process.exit(0);
    } catch (error) {
        console.error('Index Migration Error:', error);
        process.exit(1);
    }
};

fixIndexes();
