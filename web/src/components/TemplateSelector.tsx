'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, Eye, Sparkles } from 'lucide-react';

interface Template {
  id: string;
  name: string;
  description: string;
  category: 'modern' | 'classic' | 'minimal';
  preview: string;
  tags: string[];
  author: string;
  version: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

interface TemplateSelectorProps {
  onTemplateSelect: (templateId: string) => void;
  selectedTemplateId?: string;
}

export function TemplateSelector({ onTemplateSelect, selectedTemplateId }: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://gaedjp6bil.execute-api.ap-northeast-2.amazonaws.com/prod';
      const response = await fetch(`${API_BASE_URL}/templates`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch templates');
      }

      const result = await response.json();
      if (result.success && result.data) {
        setTemplates(result.data);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      setError('템플릿을 불러오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'modern':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'classic':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'minimal':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'modern':
        return '💼';
      case 'classic':
        return '📋';
      case 'minimal':
        return '✨';
      default:
        return '📄';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            템플릿을 선택하세요
          </h3>
          <p className="text-gray-600">
            이력서에 적용할 템플릿을 선택해주세요
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg p-6 animate-pulse"
            >
              <div className="h-40 bg-gray-200 rounded-lg mb-4"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 rounded mb-4"></div>
              <div className="h-8 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          <Sparkles className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="text-lg font-medium">{error}</p>
        </div>
        <button
          onClick={fetchTemplates}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="text-center">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          템플릿을 선택하세요
        </h3>
        <p className="text-gray-600">
          분석된 이력서 데이터에 적용할 템플릿을 선택해주세요
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((template, index) => (
          <motion.div
            key={template.id}
            className={`relative bg-white rounded-xl shadow-lg p-6 cursor-pointer transition-all duration-300 hover:shadow-xl border-2 ${
              selectedTemplateId === template.id
                ? 'border-blue-500 ring-2 ring-blue-200'
                : 'border-transparent hover:border-gray-200'
            }`}
            onClick={() => onTemplateSelect(template.id)}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {/* 선택 표시 */}
            {selectedTemplateId === template.id && (
              <motion.div
                className="absolute top-4 right-4 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <Check className="w-4 h-4 text-white" />
              </motion.div>
            )}

            {/* 템플릿 미리보기 */}
            <div className="relative mb-4">
              <div className="h-40 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                <div className="text-4xl">{getCategoryIcon(template.category)}</div>
              </div>
              
              {/* 카테고리 배지 */}
              <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(template.category)}`}>
                {template.category}
              </div>
            </div>

            {/* 템플릿 정보 */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-1">
                {template.name}
              </h4>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                {template.description}
              </p>

              {/* 태그들 */}
              <div className="flex flex-wrap gap-1 mb-4">
                {template.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
                {template.tags.length > 3 && (
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                    +{template.tags.length - 3}
                  </span>
                )}
              </div>

              {/* 선택 버튼 */}
              <button
                className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
                  selectedTemplateId === template.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onTemplateSelect(template.id);
                }}
              >
                {selectedTemplateId === template.id ? (
                  <span className="flex items-center justify-center">
                    <Check className="w-4 h-4 mr-2" />
                    선택됨
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    <Eye className="w-4 h-4 mr-2" />
                    선택하기
                  </span>
                )}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 선택된 템플릿 정보 */}
      {selectedTemplateId && (
        <motion.div
          className="bg-blue-50 rounded-lg p-4 border border-blue-200"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="flex items-center">
            <Check className="w-5 h-5 text-blue-600 mr-2" />
            <span className="font-medium text-blue-900">
              {templates.find(t => t.id === selectedTemplateId)?.name} 템플릿이 선택되었습니다
            </span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}