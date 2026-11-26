import { api } from '../services/api';

export async function downloadFile(fileId: number | string, fileName: string): Promise<void> {
  const file = await api.downloadFile(fileId);
  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || 'download';
  document.body.appendChild(link);

  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }
}
