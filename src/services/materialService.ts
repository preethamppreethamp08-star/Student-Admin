import { ALLOWED_MATERIAL_EXTENSIONS, MAX_UPLOAD_BYTES } from '../config/apiConfig';
import { ApiError, StudyMaterial } from '../types/lms';
import { getFileExtension, triggerBlobDownload } from '../utils/formatters';
import { apiDownloadBlob, apiRequest } from './httpClient';

export function validateMaterialFile(file: File): void {
  const ext = getFileExtension(file.name);
  if (!ALLOWED_MATERIAL_EXTENSIONS.includes(ext)) {
    throw new ApiError(
      `Unsupported file format (${ext || 'unknown'}). Allowed formats: PDF, PPT, PPTX, DOC, DOCX.`,
      400
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError('File size exceeds the 50 MB upload limit.', 400);
  }
}

export const materialService = {
  listMaterials(): Promise<StudyMaterial[]> {
    return apiRequest<StudyMaterial[]>('/materials');
  },

  uploadMaterial(payload: {
    subjectName: string;
    title: string;
    description: string;
    file: File;
  }): Promise<StudyMaterial> {
    validateMaterialFile(payload.file);
    const formData = new FormData();
    formData.append('subjectName', payload.subjectName);
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('file', payload.file);
    return apiRequest<StudyMaterial>('/materials', {
      method: 'POST',
      body: formData,
    });
  },

  updateMaterial(
    id: number,
    payload: {
      subjectName: string;
      title: string;
      description: string;
      file?: File;
    }
  ): Promise<StudyMaterial> {
    if (payload.file) {
      validateMaterialFile(payload.file);
    }
    const formData = new FormData();
    formData.append('subjectName', payload.subjectName);
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    if (payload.file) {
      formData.append('file', payload.file);
    }
    return apiRequest<StudyMaterial>(`/materials/${id}`, {
      method: 'PUT',
      body: formData,
    });
  },

  deleteMaterial(id: number): Promise<void> {
    return apiRequest<void>(`/materials/${id}`, { method: 'DELETE' });
  },

  async downloadMaterial(material: StudyMaterial): Promise<void> {
    const { blob, fileName } = await apiDownloadBlob(`/materials/${material.id}/download`);
    triggerBlobDownload(blob, fileName || material.fileName);
  },
};
