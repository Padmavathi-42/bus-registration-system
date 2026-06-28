import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JSON_DB_DIR = path.join(__dirname, '../data');
const JSON_DB_PATH = path.join(JSON_DB_DIR, 'db.json');

// Ensure data directory and db.json exist
if (!fs.existsSync(JSON_DB_DIR)) {
  fs.mkdirSync(JSON_DB_DIR, { recursive: true });
}
if (!fs.existsSync(JSON_DB_PATH)) {
  fs.writeFileSync(JSON_DB_PATH, JSON.stringify({
    users: [],
    routes: [],
    tickets: [],
    queries: []
  }, null, 2));
}

let useMongo = false;

export const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/college-bus';
  try {
    // Set a short timeout (3 seconds) so we don't hang if Mongo isn't running
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log('✅ MongoDB Connected successfully.');
    useMongo = true;
  } catch (err) {
    console.warn('⚠️ MongoDB connection failed. Falling back to local JSON file database.');
    console.log(`📂 JSON DB Location: ${JSON_DB_PATH}`);
    useMongo = false;
  }
};

// JSON database CRUD helper methods
const readJSON = () => {
  try {
    const data = fs.readFileSync(JSON_DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { users: [], routes: [], tickets: [], queries: [] };
  }
};

const writeJSON = (data) => {
  fs.writeFileSync(JSON_DB_PATH, JSON.stringify(data, null, 2));
};

const generateId = () => Math.random().toString(36).substring(2, 11);

export const getDB = () => {
  return {
    isMongo: () => useMongo,
    
    // Unified database operations
    find: async (modelName, query = {}) => {
      if (useMongo) {
        return await mongoose.model(modelName).find(query);
      }
      
      const data = readJSON();
      const collection = data[modelName.toLowerCase() + 's'] || [];
      
      return collection.filter(item => {
        for (let key in query) {
          if (query[key] !== undefined && item[key] !== query[key]) {
            return false;
          }
        }
        return true;
      });
    },

    findOne: async (modelName, query = {}) => {
      if (useMongo) {
        return await mongoose.model(modelName).findOne(query);
      }
      
      const data = readJSON();
      const collection = data[modelName.toLowerCase() + 's'] || [];
      
      return collection.find(item => {
        for (let key in query) {
          if (query[key] !== undefined && item[key] !== query[key]) {
            return false;
          }
        }
        return true;
      }) || null;
    },

    findById: async (modelName, id) => {
      if (useMongo) {
        return await mongoose.model(modelName).findById(id);
      }
      
      const data = readJSON();
      const collection = data[modelName.toLowerCase() + 's'] || [];
      return collection.find(item => item._id === id || item.id === id) || null;
    },

    create: async (modelName, docData) => {
      if (useMongo) {
        const Model = mongoose.model(modelName);
        const newDoc = new Model(docData);
        return await newDoc.save();
      }
      
      const data = readJSON();
      const collectionName = modelName.toLowerCase() + 's';
      const collection = data[collectionName] || [];
      
      const newDoc = {
        _id: generateId(),
        id: generateId(),
        createdAt: new Date().toISOString(),
        ...docData
      };
      
      collection.push(newDoc);
      data[collectionName] = collection;
      writeJSON(data);
      return newDoc;
    },

    findByIdAndUpdate: async (modelName, id, updateData, options = { new: true }) => {
      if (useMongo) {
        return await mongoose.model(modelName).findByIdAndUpdate(id, updateData, options);
      }
      
      const data = readJSON();
      const collectionName = modelName.toLowerCase() + 's';
      const collection = data[collectionName] || [];
      
      let index = collection.findIndex(item => item._id === id || item.id === id);
      if (index === -1) return null;
      
      const updated = {
        ...collection[index],
        ...updateData,
        updatedAt: new Date().toISOString()
      };
      
      collection[index] = updated;
      data[collectionName] = collection;
      writeJSON(data);
      return updated;
    },

    deleteOne: async (modelName, query = {}) => {
      if (useMongo) {
        return await mongoose.model(modelName).deleteOne(query);
      }
      
      const data = readJSON();
      const collectionName = modelName.toLowerCase() + 's';
      const collection = data[collectionName] || [];
      
      const originalLength = collection.length;
      const filtered = collection.filter(item => {
        for (let key in query) {
          if (query[key] !== undefined && item[key] !== query[key]) {
            return true;
          }
        }
        return false;
      });
      
      data[collectionName] = filtered;
      writeJSON(data);
      return { deletedCount: originalLength - filtered.length };
    }
  };
};
