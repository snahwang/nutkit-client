'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { UploadZone } from '@/components/UploadZone';
import { ProgressTracker } from '@/components/ProgressTracker';
import { TemplateSelector } from '@/components/TemplateSelector';
import { ResumeBuilder } from '@/components/ResumeBuilder';
import { TemplateConfirmation } from '@/components/TemplateConfirmation';
import { useUpload } from '@/hooks/useUpload';
import { api } from '@/lib/api';
import { FileText, Sparkles, ArrowRight, Download } from 'lucide-react';

export default function Home() {
  const {
    isUploading,
    uploadProgress,
    processingStatus,
    error,
    jobId,
    session,
    uploadPDF,
    clearError,
    reset,
  } = useUpload();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showResumeBuilder, setShowResumeBuilder] = useState(false);
  const [showTemplateConfirmation, setShowTemplateConfirmation] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<{ templateId: string; previewHtml: string } | null>(null);

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    clearError();
    try {
      await uploadPDF(file);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setShowResumeBuilder(false);
    reset();
  };

  const handleShowResumeBuilder = () => {
    console.log('handleShowResumeBuilder called');
    console.log('processingStatus:', processingStatus);
    console.log('jobId:', jobId);
    console.log('sessionId from processingStatus:', processingStatus?.result?.sessionId);
    console.log('sessionId from session:', session?.sessionId);
    setShowResumeBuilder(true);
  };

  const handleCloseResumeBuilder = () => {
    setShowResumeBuilder(false);
  };

  const handleTemplateSelected = (templateId: string, previewHtml: string) => {
    setSelectedTemplate({ templateId, previewHtml });
    setShowResumeBuilder(false);
    setShowTemplateConfirmation(true);
  };

  const handleCloseTemplateConfirmation = () => {
    setShowTemplateConfirmation(false);
    setSelectedTemplate(null);
  };

  const handleBackToTemplateSelection = () => {
    setShowTemplateConfirmation(false);
    setShowResumeBuilder(true);
  };

  const isProcessing = processingStatus && processingStatus.status !== 'completed' && processingStatus.status !== 'failed' && processingStatus.status !== 'ai_analyzed';
  const isCompleted = processingStatus?.status === 'completed' || processingStatus?.status === 'ai_analyzed';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 헤더 */}
      <header className="relative overflow-hidden bg-white shadow-sm">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 to-purple-600/5" />
        <div className="relative max-w-7xl mx-auto px-4 py-8">
          <div className="text-center">
            <motion.div
              className="inline-flex items-center space-x-2 mb-4"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <FileText className="w-8 h-8 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900">Resume Builder</h1>
              <Sparkles className="w-6 h-6 text-purple-600" />
            </motion.div>
            
            <motion.p
              className="text-lg text-gray-600 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              PDF 이력서를 업로드하면 Claude AI가 내용을 분석하여 더 나은 이력서를 만들어드립니다
            </motion.p>
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      {!showTemplateConfirmation && (
        <main className="max-w-4xl mx-auto px-4 py-12">
        <div className="space-y-12">
          {/* 업로드 영역 */}
          {!isProcessing && !isCompleted && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="text-center mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  이력서를 업로드하세요
                </h2>
                <p className="text-gray-600">
                  PDF 형식의 이력서를 업로드하면 AI가 자동으로 분석합니다
                </p>
              </div>

              <UploadZone
                onFileSelect={handleFileSelect}
                isUploading={isUploading}
                error={error}
              />

              {error && (
                <motion.div
                  className="mt-4 text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <button
                    onClick={clearError}
                    className="text-sm text-blue-600 hover:text-blue-700 underline"
                  >
                    다시 시도하기
                  </button>
                </motion.div>
              )}
            </motion.section>
          )}

          {/* 진행 상태 */}
          {(isUploading || processingStatus) && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="text-center mb-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                  {isCompleted ? '분석 완료!' : '이력서 분석 중...'}
                </h2>
                <p className="text-gray-600">
                  {isCompleted 
                    ? 'AI 분석이 완료되었습니다. 결과를 확인해보세요.'
                    : '잠시만 기다려주세요. AI가 이력서를 분석하고 있습니다.'
                  }
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-8">
                <ProgressTracker
                  uploadProgress={uploadProgress}
                  processingStatus={processingStatus}
                  isUploading={isUploading}
                />
              </div>
            </motion.section>
          )}

          {/* 완료 상태 - ResumeBuilder 열기 전 */}
          {isCompleted && processingStatus && !showResumeBuilder && (
            <motion.section
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="bg-green-50 rounded-xl p-8 border border-green-200">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                  <Sparkles className="w-8 h-8 text-green-600" />
                </div>
                
                <h3 className="text-xl font-semibold text-green-900 mb-2">
                  이력서 분석이 완료되었습니다!
                </h3>
                
                <p className="text-green-700 mb-6">
                  Claude AI가 이력서를 성공적으로 분석했습니다. 이제 템플릿을 선택해서 새로운 이력서를 생성해보세요.
                  {processingStatus.result && (
                    <span className="block mt-2 text-sm">
                      Job ID: {jobId}
                    </span>
                  )}
                </p>

                <div className="space-y-4">
                  <button 
                    onClick={handleShowResumeBuilder}
                    className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    이력서 생성하기
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </button>
                  
                  <button
                    onClick={handleReset}
                    className="block mx-auto text-sm text-gray-600 hover:text-gray-700 underline"
                  >
                    새 이력서 업로드하기
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {/* ResumeBuilder 모달 */}
          {showResumeBuilder && jobId && (
            <ResumeBuilder
              jobId={jobId}
              sessionId={processingStatus?.result?.sessionId || session?.sessionId || 'fallback-session'}
              onClose={handleCloseResumeBuilder}
              resumeData={processingStatus?.result?.aiAnalysis}
              onTemplateSelected={handleTemplateSelected}
            />
          )}

          {/* 기능 설명 */}
          {!isProcessing && !isCompleted && (
            <motion.section
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="grid md:grid-cols-3 gap-8 mt-16">
                <div className="p-6">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">PDF 업로드</h3>
                  <p className="text-sm text-gray-600">
                    기존 이력서 PDF를 업로드하면 자동으로 텍스트를 추출합니다
                  </p>
                </div>

                <div className="p-6">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="w-6 h-6 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">AI 분석</h3>
                  <p className="text-sm text-gray-600">
                    Claude AI가 이력서 내용을 구조화하고 개선점을 제안합니다
                  </p>
                </div>

                <div className="p-6">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <ArrowRight className="w-6 h-6 text-green-600" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">새 이력서</h3>
                  <p className="text-sm text-gray-600">
                    분석 결과를 바탕으로 전문적인 새 이력서를 생성합니다
                  </p>
                </div>
              </div>
            </motion.section>
          )}
        </div>
        </main>
      )}

      {/* TemplateConfirmation 페이지 (메인 콘텐츠 대신 표시) */}
      {showTemplateConfirmation && selectedTemplate && jobId && (
        <TemplateConfirmation
          templateId={selectedTemplate.templateId}
          previewHtml={selectedTemplate.previewHtml}
          jobId={jobId}
          sessionId={processingStatus?.result?.sessionId || session?.sessionId || 'fallback-session'}
          onClose={handleCloseTemplateConfirmation}
          onBack={handleBackToTemplateSelection}
        />
      )}
    </div>
  );
}