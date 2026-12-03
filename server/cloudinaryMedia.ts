import { v2 as cloudinary } from 'cloudinary';

export interface CloudinaryConfig {
  configured: boolean;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryUploadAdapter {
  uploadBuffer(params: {
    buffer: Buffer;
    resourceType: 'image' | 'video';
    folder: string;
    format: string;
    config: CloudinaryConfig;
  }): Promise<{ secure_url: string; public_id: string }>;
  destroyAsset(params: {
    publicId: string;
    resourceType: 'image' | 'video';
    config: CloudinaryConfig;
  }): Promise<void>;
}

export function resolveCloudinaryConfig(
  env: NodeJS.ProcessEnv = process.env
): CloudinaryConfig {
  const cloudName = (env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (env.CLOUDINARY_API_SECRET || '').trim();

  return {
    configured: Boolean(cloudName && apiKey && apiSecret),
    cloudName,
    apiKey,
    apiSecret,
  };
}

const defaultCloudinaryAdapter: CloudinaryUploadAdapter = {
  async uploadBuffer({ buffer, resourceType, folder, format, config }) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });

    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: resourceType,
          format,
          use_filename: false,
          unique_filename: true,
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            reject(error || new Error('Cloudinary did not return a secure_url.'));
            return;
          }
          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        }
      );
      stream.end(buffer);
    });
  },

  async destroyAsset({ publicId, resourceType, config }) {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate: true,
    });
  },
};

export function parseCloudinaryAssetFromUrl(
  rawUrl: string,
  expectedCloudName: string
): { publicId: string; resourceType: 'image' | 'video' } | null {
  if (!rawUrl || !expectedCloudName) return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  // Expected: [cloudName, resourceType, 'upload', ...transformations?, v123?, ...publicIdParts]
  if (segments.length < 4) return null;
  if (segments[0] !== expectedCloudName) return null;

  const resourceType = segments[1];
  if (resourceType !== 'image' && resourceType !== 'video') return null;
  if (segments[2] !== 'upload') return null;

  const rest = segments.slice(3);
  // Skip transformation segments or version segment (v123456789)
  let startIdx = 0;
  for (let i = 0; i < rest.length; i += 1) {
    if (/^v\d+$/.test(rest[i])) {
      startIdx = i + 1;
      break;
    }
  }
  const idParts = rest.slice(startIdx);
  if (idParts.length === 0) return null;

  const joined = idParts.join('/');
  const publicId = joined.replace(/\.[a-zA-Z0-9]+$/, '');
  if (!publicId || publicId.includes('..')) return null;

  return { publicId, resourceType };
}

export async function uploadValidatedMediaToCloudinary(params: {
  buffer: Buffer;
  kind: 'image' | 'video';
  ext: 'jpg' | 'png' | 'webp' | 'mp4';
  mimeType: string;
  config?: CloudinaryConfig;
  adapter?: CloudinaryUploadAdapter;
}): Promise<
  | {
      ok: true;
      url: string;
      publicId: string;
      kind: 'image' | 'video';
      mimeType: string;
      sizeBytes: number;
      provider: 'cloudinary';
    }
  | { ok: false; status: number; error: string }
> {
  const config = params.config ?? resolveCloudinaryConfig();
  if (!config.configured) {
    return {
      ok: false,
      status: 503,
      error: 'Cloudinary environment variables are not configured.',
    };
  }

  const adapter = params.adapter ?? defaultCloudinaryAdapter;
  try {
    const uploaded = await adapter.uploadBuffer({
      buffer: params.buffer,
      resourceType: params.kind,
      folder: 'ifri/listings',
      format: params.ext,
      config,
    });

    return {
      ok: true,
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      kind: params.kind,
      mimeType: params.mimeType,
      sizeBytes: params.buffer.length,
      provider: 'cloudinary',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Cloudinary upload failed.';
    return {
      ok: false,
      status: 502,
      error: `Cloudinary upload failed: ${message}`,
    };
  }
}

export async function deleteCloudinaryAssetsByUrls(
  urls: string[],
  options?: {
    config?: CloudinaryConfig;
    adapter?: CloudinaryUploadAdapter;
  }
): Promise<number> {
  const config = options?.config ?? resolveCloudinaryConfig();
  if (!config.configured || urls.length === 0) return 0;

  const adapter = options?.adapter ?? defaultCloudinaryAdapter;
  let deleted = 0;

  for (const url of urls) {
    const asset = parseCloudinaryAssetFromUrl(url, config.cloudName);
    if (!asset) continue;
    try {
      await adapter.destroyAsset({
        publicId: asset.publicId,
        resourceType: asset.resourceType,
        config,
      });
      deleted += 1;
    } catch {
      // Best-effort cleanup
    }
  }

  return deleted;
}
