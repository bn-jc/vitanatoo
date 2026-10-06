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
            reject(new Error("Erro ao processar resposta do servidor."));
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            reject(new Error(data.error || `Upload falhou com status: ${xhr.status}`));
          } catch {
            reject(new Error(`Upload falhou com status: ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => reject(new Error("Erro de rede durante o upload. Por favor, verifique a sua ligação."));
      xhr.send(formData);
    } catch (err) {
      reject(err);
    }
  });
}
