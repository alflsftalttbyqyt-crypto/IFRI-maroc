import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deleteCloudinaryAssetsByUrls,
  parseCloudinaryAssetFromUrl,
  resolveCloudinaryConfig,
  uploadValidatedMediaToCloudinary,
  type CloudinaryUploadAdapter,
} from './cloudinaryMedia.ts';

test('resolveCloudinaryConfig reads and trims server env variables', () => {
  const unset = resolveCloudinaryConfig({});
  assert.equal(unset.configured, false);

  const valid = resolveCloudinaryConfig({
    CLOUDINARY_CLOUD_NAME: ' rwudvbjw ',
    CLOUDINARY_API_KEY: ' 123456 ',
    CLOUDINARY_API_SECRET: ' secret_val ',
  });
  assert.equal(valid.configured, true);
  assert.equal(valid.cloudName, 'rwudvbjw');
  assert.equal(valid.apiKey, '123456');
  assert.equal(valid.apiSecret, 'secret_val');
});

test('uploadValidatedMediaToCloudinary returns permanent secure_url and handles failures cleanly', async () => {
  const config = {
    configured: true,
    cloudName: 'rwudvbjw',
    apiKey: '123456',
    apiSecret: 'secret_val',
  };

  const mockAdapter: CloudinaryUploadAdapter = {
    async uploadBuffer({ folder, resourceType, format }) {
      assert.equal(folder, 'ifri/listings');
      assert.equal(resourceType, 'image');
      assert.equal(format, 'jpg');
      return {
        secure_url: 'https://res.cloudinary.com/rwudvbjw/image/upload/v1700000000/ifri/listings/abc.jpg',
        public_id: 'ifri/listings/abc',
      };
    },
    async destroyAsset() {},
  };

  const okRes = await uploadValidatedMediaToCloudinary({
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    kind: 'image',
    ext: 'jpg',
    mimeType: 'image/jpeg',
    config,
    adapter: mockAdapter,
  });

  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(
      okRes.url,
      'https://res.cloudinary.com/rwudvbjw/image/upload/v1700000000/ifri/listings/abc.jpg'
    );
    assert.equal(okRes.provider, 'cloudinary');
  }

  const failingAdapter: CloudinaryUploadAdapter = {
    async uploadBuffer() {
      throw new Error('Invalid Signature');
    },
    async destroyAsset() {},
  };

  const errRes = await uploadValidatedMediaToCloudinary({
    buffer: Buffer.from([0xff, 0xd8, 0xff]),
    kind: 'image',
    ext: 'jpg',
    mimeType: 'image/jpeg',
    config,
    adapter: failingAdapter,
  });

  assert.equal(errRes.ok, false);
  if (!errRes.ok) {
    assert.equal(errRes.status, 502);
    assert.ok(errRes.error.includes('Invalid Signature'));
  }
});

test('parseCloudinaryAssetFromUrl strictly validates host and cloudName before asset cleanup', async () => {
  assert.deepEqual(
    parseCloudinaryAssetFromUrl(
      'https://res.cloudinary.com/rwudvbjw/video/upload/v1700000000/ifri/listings/tour1.mp4',
      'rwudvbjw'
    ),
    { publicId: 'ifri/listings/tour1', resourceType: 'video' }
  );

  // Reject wrong cloudName or untrusted host
  assert.equal(
    parseCloudinaryAssetFromUrl(
      'https://evil.example.com/rwudvbjw/image/upload/v1/ifri/listings/a.jpg',
      'rwudvbjw'
    ),
    null
  );
  assert.equal(
    parseCloudinaryAssetFromUrl(
      'https://res.cloudinary.com/othercloud/image/upload/v1/ifri/listings/a.jpg',
      'rwudvbjw'
    ),
    null
  );

  const destroyed: string[] = [];
  const count = await deleteCloudinaryAssetsByUrls(
    [
      'https://res.cloudinary.com/rwudvbjw/image/upload/v1700000000/ifri/listings/pic1.webp',
      '/uploads/local-only.jpg',
    ],
    {
      config: {
        configured: true,
        cloudName: 'rwudvbjw',
        apiKey: '123',
        apiSecret: 'sec',
      },
      adapter: {
        async uploadBuffer() {
          throw new Error('unused');
        },
        async destroyAsset({ publicId }) {
          destroyed.push(publicId);
        },
      },
    }
  );

  assert.equal(count, 1);
  assert.deepEqual(destroyed, ['ifri/listings/pic1']);
});
