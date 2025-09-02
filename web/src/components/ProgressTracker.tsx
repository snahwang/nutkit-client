'use client';

import { motion } from 'framer-motion';
import { CheckCircle, Clock, AlertCircle, Bot, FileText, Upload } from 'lucide-react';
import { JobStatus } from '@/lib/api';

interface ProgressTrackerProps {
  uploadProgress: number;
  processingStatus: JobStatus | null;
  isUploading: boolean;
}

interface Step {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'pending' | 'active' | 'completed' | 'failed';
}

export const ProgressTracker = ({ uploadProgress, processingStatus, isUploading }: ProgressTrackerProps) => {
  const getSteps = (): Step[] => {
    const steps: Step[] = [
      {
        id: 'upload',
        title: '파일 업로드',
        description: 'PDF 파일을 서버로 업로드',
        icon: <Upload className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'extract',
        title: '텍스트 추출',
        description: 'PDF에서 텍스트 내용을 추출',
        icon: <FileText className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'analyze',
        title: 'AI 분석',
        description: 'Claude AI로 이력서 내용을 구조화',
        icon: <Bot className="w-5 h-5" />,
        status: 'pending',
      },
      {
        id: 'complete',
        title: '분석 완료',
        description: '새로운 이력서 생성 준비 완료',
        icon: <CheckCircle className="w-5 h-5" />,
        status: 'pending',
      },
    ];

    // 업로드 상태 업데이트
    if (isUploading) {
      steps[0].status = 'active';
    } else if (uploadProgress >= 100 || processingStatus) {
      steps[0].status = 'completed';
    }

    // 처리 상태에 따른 업데이트
    if (processingStatus) {
      switch (processingStatus.status) {
        case 'processing':
          steps[1].status = 'active';
          break;
        case 'text_extracted':
          steps[1].status = 'completed';
          steps[2].status = 'active';
          break;
        case 'ai_analyzing':
          steps[1].status = 'completed';
          steps[2].status = 'active';
          break;
        case 'ai_analyzed':
        case 'completed':
          steps[1].status = 'completed';
          steps[2].status = 'completed';
          steps[3].status = 'completed';
          break;
        case 'failed':
          const activeStep = steps.find(s => s.status === 'active' || s.status === 'pending');
          if (activeStep) {
            activeStep.status = 'failed';
          }
          break;
      }
    }

    return steps;
  };

  const steps = getSteps();

  const getStepColor = (status: Step['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100 border-green-500';
      case 'active':
        return 'text-blue-600 bg-blue-100 border-blue-500';
      case 'failed':
        return 'text-red-600 bg-red-100 border-red-500';
      default:
        return 'text-gray-400 bg-gray-100 border-gray-300';
    }
  };

  const getConnectorColor = (currentIndex: number) => {
    const currentStep = steps[currentIndex];
    const nextStep = steps[currentIndex + 1];
    
    if (currentStep.status === 'completed') {
      return 'bg-green-500';
    }
    return 'bg-gray-300';
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="relative">
        {/* 단계들 */}
        <div className="flex justify-between items-center">
          {steps.map((step, index) => (
            <div key={step.id} className="flex flex-col items-center relative">
              {/* 단계 원 */}
              <motion.div
                className={`
                  relative w-12 h-12 rounded-full border-2 flex items-center justify-center
                  ${getStepColor(step.status)}
                  ${step.status === 'active' ? 'animate-pulse' : ''}
                `}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
              >
                {step.status === 'active' && (
                  <motion.div
                    className="absolute inset-0 rounded-full border-2 border-current"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
                
                {step.status === 'failed' ? (
                  <AlertCircle className="w-5 h-5" />
                ) : (
                  step.icon
                )}
              </motion.div>

              {/* 단계 정보 */}
              <div className="mt-3 text-center max-w-24">
                <p className="text-sm font-medium text-gray-900">{step.title}</p>
                <p className="text-xs text-gray-600 mt-1">{step.description}</p>
              </div>

              {/* 연결선 */}
              {index < steps.length - 1 && (
                <div 
                  className={`
                    absolute top-6 left-12 w-16 h-0.5 -translate-y-0.5
                    ${getConnectorColor(index)}
                  `}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 상태 메시지 */}
      {processingStatus && (
        <motion.div
          className="mt-6 p-4 bg-blue-50 rounded-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <p className="text-sm text-blue-800">
              {processingStatus.message || `상태: ${processingStatus.status}`}
            </p>
          </div>
          
          {processingStatus.status === 'ai_analyzing' && (
            <div className="mt-2">
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-blue-200 rounded-full h-2">
                  <motion.div
                    className="bg-blue-600 h-2 rounded-full"
                    initial={{ width: "0%" }}
                    animate={{ width: "70%" }}
                    transition={{ duration: 2, ease: "easeInOut" }}
                  />
                </div>
                <span className="text-xs text-blue-700">Claude AI 분석 중...</span>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* 에러 상태 */}
      {processingStatus?.status === 'failed' && (
        <motion.div
          className="mt-6 p-4 bg-red-50 rounded-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-red-600" />
            <p className="text-sm text-red-800">
              {processingStatus.error || '처리 중 오류가 발생했습니다.'}
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
};