const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, getStorageProvider } = require('../config/cloudinary');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const ensureUploadsDir = () => {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
};

const sanitizeFilename = (originalName = 'document.pdf') => {
  const ext = path.extname(originalName).toLowerCase();
  const base = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9-_]/g, '_')
    .slice(0, 60);
  const stamp = Date.now();
  const rand = crypto.randomBytes(4).toString('hex');
  return `${base || 'project'}_${stamp}_${rand}${ext}`;
};

const uploadToCloudinary = (buffer, originalName, mimeType) =>
  new Promise((resolve, reject) => {
    const folder = process.env.CLOUDINARY_FOLDER || 'smart-campus-repository';
    const safeName = sanitizeFilename(originalName);
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'raw',
        public_id: safeName,
        use_filename: false,
        unique_filename: false,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          originalName,
          mimeType,
          size: buffer.length,
          storageProvider: 'cloudinary',
          url: result.secure_url,
          publicId: result.public_id,
          localFilename: '',
          uploadedAt: new Date(),
        });
      }
    );
    stream.end(buffer);
  });

const saveLocally = async (buffer, originalName, mimeType) => {
  ensureUploadsDir();
  const localFilename = sanitizeFilename(originalName);
  const targetPath = path.join(UPLOADS_DIR, localFilename);
  await fs.promises.writeFile(targetPath, buffer);
  return {
    originalName,
    mimeType,
    size: buffer.length,
    storageProvider: 'local',
    url: `/uploads/${localFilename}`,
    publicId: '',
    localFilename,
    uploadedAt: new Date(),
  };
};

const storeDocument = async (file) => {
  if (!file || !file.buffer) {
    throw new Error('No document file provided.');
  }
  const provider = getStorageProvider();
  if (provider === 'cloudinary') {
    try {
      return await uploadToCloudinary(file.buffer, file.originalname, file.mimetype);
    } catch (err) {
      console.error('[Storage] Cloudinary upload failed:', err.message);
      if (process.env.NODE_ENV === 'production' && process.env.STORAGE_PROVIDER === 'cloudinary') {
        throw new Error('Cloud file upload failed. Please try again.');
      }
      console.warn('[Storage] Falling back to local uploads/ storage.');
      return saveLocally(file.buffer, file.originalname, file.mimetype);
    }
  }
  return saveLocally(file.buffer, file.originalname, file.mimetype);
};

const deleteDocument = async (docMeta) => {
  if (!docMeta || docMeta.storageProvider === 'none') return;
  try {
    if (docMeta.storageProvider === 'cloudinary' && docMeta.publicId) {
      await cloudinary.uploader.destroy(docMeta.publicId, { resource_type: 'raw' });
    } else if (docMeta.storageProvider === 'local' && docMeta.localFilename) {
      const targetPath = path.join(UPLOADS_DIR, path.basename(docMeta.localFilename));
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
      }
    }
  } catch (err) {
    console.warn('[Storage] Failed to delete file:', err.message);
  }
};

const getLocalFilePath = (localFilename) => {
  if (!localFilename) return null;
  const resolved = path.join(UPLOADS_DIR, path.basename(localFilename));
  return fs.existsSync(resolved) ? resolved : null;
};

module.exports = {
  UPLOADS_DIR,
  ensureUploadsDir,
  storeDocument,
  deleteDocument,
  getLocalFilePath,
};
