'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Download, ArrowLeft, FileText } from 'lucide-react';
import { api } from '@/lib/api';

interface TemplateConfirmationProps {
  templateId: string;
  previewHtml: string;
  jobId: string;
  sessionId: string;
  onClose: () => void;
  onBack: () => void;
}

export function TemplateConfirmation({ 
  templateId, 
  previewHtml, 
  jobId, 
  sessionId, 
  onClose, 
  onBack 
}: TemplateConfirmationProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloadReady, setIsDownloadReady] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [generationJobId, setGenerationJobId] = useState<string | null>(null);
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (pollingInterval) {
        clearInterval(pollingInterval);
      }
    };
  }, [pollingInterval]);

  const pollGenerationStatus = async (generationJobId: string) => {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://gaedjp6bil.execute-api.ap-northeast-2.amazonaws.com/prod';
      const response = await fetch(`${API_BASE_URL}/resumes/${generationJobId}/generation/status`);
      
      if (!response.ok) {
        throw new Error('상태 확인에 실패했습니다.');
      }

      const result = await response.json();
      console.log('Generation status:', result);
      
      if (result.success && result.data) {
        const status = result.data.status;
        
        if (status === 'completed' && result.data.downloadUrl) {
          setDownloadUrl(result.data.downloadUrl);
          setIsDownloadReady(true);
          setIsGenerating(false);
          
          if (pollingInterval) {
            clearInterval(pollingInterval);
            setPollingInterval(null);
          }
        } else if (status === 'failed') {
          setError('PDF 생성에 실패했습니다.');
          setIsGenerating(false);
          
          if (pollingInterval) {
            clearInterval(pollingInterval);
            setPollingInterval(null);
          }
        }
        // 'processing' 상태일 때는 계속 폴링
      }
    } catch (error) {
      console.error('Status polling failed:', error);
      setError('상태 확인 중 오류가 발생했습니다.');
      setIsGenerating(false);
      
      if (pollingInterval) {
        clearInterval(pollingInterval);
        setPollingInterval(null);
      }
    }
  };

  const handleGeneratePDF = async () => {
    try {
      setIsGenerating(true);
      setError(null);

      // 이력서 생성 요청 (비동기)
      const result = await api.generateResume(sessionId, templateId, jobId);
      
      if (result.generationJobId) {
        setGenerationJobId(result.generationJobId);
        
        // 상태 폴링 시작
        const interval = setInterval(() => {
          pollGenerationStatus(result.generationJobId);
        }, 2000); // 2초마다 폴링
        
        setPollingInterval(interval);
      } else if (result.downloadUrl) {
        // 즉시 완료된 경우 (기존 로직 유지)
        setDownloadUrl(result.downloadUrl);
        setIsDownloadReady(true);
        setIsGenerating(false);
      } else {
        throw new Error('생성 작업을 시작할 수 없습니다.');
      }
    } catch (error) {
      console.error('PDF generation failed:', error);
      setError(error instanceof Error ? error.message : 'PDF 생성에 실패했습니다.');
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!downloadUrl) return;
    
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'resume.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* 헤더 */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-2xl font-semibold text-gray-900">선택한 템플릿 미리보기</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 미리보기 콘텐츠 */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* 좌측: 작은 미리보기 */}
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-6 text-center">템플릿 미리보기</h3>
              
              <div className="flex justify-center mb-6">
                <div className="bg-white shadow-lg rounded-lg overflow-hidden transform scale-50 origin-top border">
                  <div 
                    ref={previewRef}
                    className="w-[400px] h-auto p-4"
                    style={{ fontSize: '8px', lineHeight: '1.3' }}
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                </div>
              </div>
            </div>

            {/* 우측: 액션 버튼들 */}
            <div className="flex-1 lg:max-w-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">액션</h3>
              
              <div className="space-y-4">
                {!isDownloadReady && !isGenerating && (
                  <button
                    onClick={handleGeneratePDF}
                    className="w-full inline-flex items-center justify-center px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg"
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    이 템플릿으로 PDF 생성하기
                  </button>
                )}

                {isGenerating && (
                  <div className="w-full inline-flex items-center justify-center px-6 py-4 bg-gray-100 text-gray-600 rounded-lg font-medium text-lg">
                    <div className="w-5 h-5 border-2 border-gray-400 border-t-blue-600 rounded-full animate-spin mr-2" />
                    PDF 파일 생성 중...
                  </div>
                )}

                {isDownloadReady && (
                  <button
                    onClick={handleDownload}
                    className="w-full inline-flex items-center justify-center px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-lg"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    PDF 다운로드
                  </button>
                )}

                <button
                  onClick={onBack}
                  className="w-full inline-flex items-center justify-center px-6 py-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  다른 템플릿 선택하기
                </button>

                {error && (
                  <div className="text-red-600 text-sm text-center p-4 bg-red-50 rounded-lg">
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}