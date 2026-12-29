/** What the owner reads when it fails for no reason they could act on. */
export const UPLOAD_FAILED = "Não conseguimos enviar o ficheiro. Veja a ligação à internet e tente de novo.";

/**
 * Uploads one file to POST /api/upload (which stores it in S3, see
 * src/lib/storage.ts) and resolves with its public URL. Uses XHR rather than
 * fetch() so `onProgress` can report the upload percentage as it goes.
 * Rejects with the server's own error message when there is one.
 */
export function uploadWithProgress(file: File, onProgress?: (percent: number) => void): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload", true);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress?.(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve({ url: data.url });
          } catch {
            reject(new Error(UPLOAD_FAILED));
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            reject(new Error(data.error || UPLOAD_FAILED));
          } catch {
            reject(new Error(UPLOAD_FAILED));
          }
        }
      };

      xhr.onerror = () => reject(new Error(UPLOAD_FAILED));
      xhr.send(formData);
    } catch (err) {
      reject(err);
    }
  });
}
