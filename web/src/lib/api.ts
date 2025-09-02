import axios from 'axios';

// API Gateway 엔드포인트
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://gaedjp6bil.execute-api.ap-northeast-2.amazonaws.com/prod';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API 응답 타입들
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface Session {
  sessionId: string;
  createdAt: string;
  expiresAt: string;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  uploadId: string;
  jobId: string;
  s3Key: string;
}

export interface JobStatus {
  jobId: string;
  status: 'pending' | 'processing' | 'text_extracted' | 'ai_analyzing' | 'ai_analyzed' | 'completed' | 'failed';
  progress: number;
  type: string;
  createdAt: string;
  updatedAt: string;
  message?: string;
  result?: any;
  error?: string;
}

// API 함수들
export const api = {
  // 세션 생성
  createSession: async (): Promise<Session> => {
    const response = await apiClient.post<ApiResponse<Session>>('/sessions');
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to create session');
    }
    return response.data.data!;
  },

  // 업로드 URL 요청
  requestUploadUrl: async (sessionId: string, fileName: string, fileSize: number): Promise<UploadUrlResponse> => {
    const response = await apiClient.post<ApiResponse<UploadUrlResponse>>('/uploads/url', {
      sessionId,
      fileName,
      fileSize,
      contentType: 'application/pdf',
    });
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get upload URL');
    }
    return response.data.data!;
  },

  // PDF 파일 S3에 업로드
  uploadToS3: async (uploadUrl: string, file: File): Promise<void> => {
    await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': 'application/pdf',
      },
    });
  },

  // 업로드 완료 알림
  completeUpload: async (sessionId: string, uploadId: string, jobId: string, s3Key: string): Promise<void> => {
    const response = await apiClient.post<ApiResponse>('/uploads/complete', {
      sessionId,
      uploadId,
      jobId,
      s3Key,
    });
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to complete upload');
    }
  },

  // 작업 상태 조회
  getJobStatus: async (jobId: string): Promise<JobStatus> => {
    const response = await apiClient.get<ApiResponse<JobStatus>>(`/jobs/${jobId}/status`);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to get job status');
    }
    return response.data.data!;
  },

  // 헬스체크
  healthCheck: async (): Promise<{ message: string; timestamp: string }> => {
    const response = await apiClient.get<ApiResponse>('/health');
    return response.data.data || response.data;
  },

  // 이력서 생성
  generateResume: async (sessionId: string, templateId: string, jobId: string): Promise<any> => {
    const response = await apiClient.post<ApiResponse>('/resumes', {
      sessionId,
      templateId,
      jobId,
    });
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to generate resume');
    }
    return response.data.data!;
  },
};