const { v2: cloudinary } = require('cloudinary');

const hasCloudinaryCredentials = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const getStorageProvider = () => {
  const requested = (process.env.STORAGE_PROVIDER || 'auto').toLowerCase();
  if (requested === 'local') return 'local';
  if (requested === 'cloudinary') {
    return hasCloudinaryCredentials() ? 'cloudinary' : 'local';
  }
  return hasCloudinaryCredentials() ? 'cloudinary' : 'local';
};

if (hasCloudinaryCredentials()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

module.exports = {
  cloudinary,
  hasCloudinaryCredentials,
  getStorageProvider,
};
