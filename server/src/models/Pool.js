import mongoose from 'mongoose';

const schema = new mongoose.Schema({ _id: String, lines: Object });

export default mongoose.model('Pool', schema);