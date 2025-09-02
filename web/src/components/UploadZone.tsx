'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  isUploading: boolean;
  error?: string | null;
}

export const UploadZone = ({ onFileSelect, isUploading, error }: UploadZoneProps) => {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    multiple: false,
    disabled: isUploading,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const getZoneState = () => {
    if (isUploading) return 'uploading';
    if (error) return 'error';
    if (isDragReject) return 'reject';
    if (isDragActive) return 'active';
    return 'default';
  };

  const zoneState = getZoneState();

  const zoneStyles = {
    default: 'border-gray-300 bg-gray-50 hover:bg-gray-100',
    active: 'border-blue-500 bg-blue-50',
    reject: 'border-red-500 bg-red-50',
    uploading: 'border-blue-500 bg-blue-50 cursor-wait',
    error: 'border-red-500 bg-red-50',
  };

  const iconStyles = {
    default: 'text-gray-400',
    active: 'text-blue-500',
    reject: 'text-red-500',
    uploading: 'text-blue-500',
    error: 'text-red-500',
  };

  return (
    <div className="w-full">
      <motion.div
        {...(getRootProps() as any)}
        className={`
          relative border-2 border-dashed rounded-lg p-12 text-center cursor-pointer
          transition-all duration-200 ease-in-out
          ${zoneStyles[zoneState]}
          ${isUploading ? 'pointer-events-none' : ''}
        `}
        whileHover={!isUploading ? { scale: 1.01 } : {}}
        whileTap={!isUploading ? { scale: 0.99 } : {}}
      >
        <input {...getInputProps()} />
        
        <div className="space-y-4">
          {/* 아이콘 */}
          <div className={`mx-auto w-12 h-12 ${iconStyles[zoneState]}`}>
            {zoneState === 'error' ? (
              <AlertCircle className="w-12 h-12" />
            ) : zoneState === 'uploading' ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Upload className="w-12 h-12" />
              </motion.div>
            ) : (
              <FileText className="w-12 h-12" />
            )}
          </div>

          {/* 메시지 */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">
              {zoneState === 'uploading' && '파일 업로드 중...'}
              {zoneState === 'active' && '파일을 여기에 놓으세요'}
              {zoneState === 'reject' && 'PDF 파일만 업로드 가능합니다'}
              {zoneState === 'error' && '업로드 실패'}
              {zoneState === 'default' && 'PDF 이력서를 업로드하세요'}
            </h3>
            
            <p className="text-gray-600">
              {zoneState === 'uploading' && '잠시만 기다려주세요...'}
              {zoneState === 'active' && 'PDF 파일을 드래그해서 놓거나 클릭해서 선택하세요'}
              {zoneState === 'reject' && 'PDF 파일만 지원됩니다 (최대 10MB)'}
              {zoneState === 'error' && error}
              {zoneState === 'default' && '드래그 & 드롭 또는 클릭해서 파일을 선택하세요'}
            </p>
          </div>

          {/* 파일 크기 제한 정보 */}
          {zoneState === 'default' && (
            <p className="text-sm text-gray-500">
              지원 형식: PDF (최대 10MB)
            </p>
          )}
        </div>

        {/* 업로드 중 오버레이 */}
        {isUploading && (
          <motion.div
            className="absolute inset-0 bg-blue-50 bg-opacity-80 rounded-lg flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="text-center">
              <motion.div
                className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              <p className="text-blue-700 font-medium">업로드 중...</p>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};