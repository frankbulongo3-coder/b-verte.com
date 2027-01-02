-- Allow phone videos and larger media uploads in the public media bucket.
-- The client enforces the same limits (100 MB video, 20 MB image).

update storage.buckets
set
  file_size_limit = 104857600,
  allowed_mime_types = array[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/avif',
    'image/heic',
    'image/heif',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'video/3gpp',
    'video/x-m4v',
    'video/ogg',
    'video/mpeg'
  ]
where id = 'media';
