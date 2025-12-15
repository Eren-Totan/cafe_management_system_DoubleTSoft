import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['founder', 'admin', 'manager', 'cashier', 'waiter', 'runner'], default: 'cashier' },
    fullName: { type: String, required: true },
    cafe: { type: mongoose.Schema.Types.ObjectId, ref: 'Cafe' }, // Hangi kafeye ait? (Founder için boş olabilir)
    salaryType: { type: String, enum: ['hourly', 'monthly'], default: 'monthly' },
    salaryAmount: { type: Number, default: 0 },
    monthlyHours: { type: Number, default: 160 } // [NEW] Saatlik çalışanlar için aylık tahmini çalışma saati
}, { timestamps: true });

// Şifre hashleme
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Şifre doğrulama
userSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model('User', userSchema);
