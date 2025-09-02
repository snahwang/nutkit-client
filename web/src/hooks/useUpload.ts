import { useState, useCallback, useRef, useEffect } from 'react';
import { api, Session, JobStatus } from '@/lib/api';

export interface UploadState {
  isUploading: boolean;
  uploadProgress: number;
  processingStatus: JobStatus | null;
  error: string | null;
  session: Session | null;
  jobId: string | null;
}

export const useUpload = () => {
  const [state, setState] = useState<UploadState>({
    isUploading: false,
    uploadProgress: 0,
    processingStatus: null,
    error: null,
    session: null,
    jobId: null,
  });

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 컴포넌트 언마운트 시 폴링 정리
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  // 세션 생성
  const createSession = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, error: null }));
      const session = await api.createSession();
      setState(prev => ({ ...prev, session }));
      return session;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create session';
      setState(prev => ({ ...prev, error: errorMessage }));
      throw error;
    }
  }, []);

  // PDF 업로드
  const uploadPDF = useCallback(async (file: File) => {
    try {
      // 기존 폴링 정리
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }

      setState(prev => ({ 
        ...prev, 
        isUploading: true, 
        uploadProgress: 0, 
        error: null,
        processingStatus: null 
      }));

      console.log('Starting PDF upload...', file.name);

      // 세션 생성
      const session = await createSession();
      console.log('Session created:', session.sessionId);

      // 업로드 URL 요청
      setState(prev => ({ ...prev, uploadProgress: 10 }));
      const uploadData = await api.requestUploadUrl(
        session.sessionId,
        file.name,
        file.size
      );
      
      console.log('Upload URL received:', uploadData);

      setState(prev => ({ ...prev, jobId: uploadData.jobId, uploadProgress: 20 }));

      // S3에 파일 업로드
      setState(prev => ({ ...prev, uploadProgress: 30 }));
      await api.uploadToS3(uploadData.uploadUrl, file);
      
      console.log('File uploaded to S3');

      setState(prev => ({ ...prev, uploadProgress: 70 }));

      // 업로드 완료 알림
      await api.completeUpload(
        session.sessionId,
        uploadData.uploadId,
        uploadData.jobId,
        uploadData.s3Key
      );
      
      console.log('Upload completed, starting polling...');

      setState(prev => ({ 
        ...prev, 
        uploadProgress: 100, 
        isUploading: false 
      }));

      // 처리 상태 폴링 시작
      startPolling(uploadData.jobId);

      return uploadData.jobId;
    } catch (error) {
      console.error('Upload failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      setState(prev => ({ 
        ...prev, 
        isUploading: false, 
        uploadProgress: 0, 
        error: errorMessage 
      }));
      throw error;
    }
  }, [createSession]);

  // 작업 상태 폴링
  const startPolling = useCallback((jobId: string) => {
    console.log('Starting polling for job:', jobId);
    
    // 기존 폴링이 있으면 정리
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    pollingIntervalRef.current = setInterval(async () => {
      try {
        console.log('Polling job status for:', jobId);
        const status = await api.getJobStatus(jobId);
        console.log('Job status received:', status);
        
        setState(prev => ({ ...prev, processingStatus: status }));

        // 완료되거나 실패하면 폴링 중단 (ai_analyzed도 완료 상태로 처리)
        if (status.status === 'completed' || status.status === 'failed' || status.status === 'ai_analyzed') {
          console.log('Job finished, stopping polling. Final status:', status.status);
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
        setState(prev => ({ ...prev, error: 'Failed to check job status' }));
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      }
    }, 2000); // 2초마다 폴링
  }, []);

  // 상태 초기화
  const reset = useCallback(() => {
    // 폴링 정리
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    setState({
      isUploading: false,
      uploadProgress: 0,
      processingStatus: null,
      error: null,
      session: null,
      jobId: null,
    });
  }, []);

  // 에러 클리어
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    uploadPDF,
    createSession,
    reset,
    clearError,
  };
};