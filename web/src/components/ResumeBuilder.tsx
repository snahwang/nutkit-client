'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Download, FileText, Eye, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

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

interface ResumeData {
  personalInfo: {
    name: string;
    email: string;
    phone: string;
    address: string;
    linkedin?: string;
    website?: string;
  };
  summary: string;
  experience: Array<{
    company: string;
    position: string;
    duration: string;
    description: string;
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    duration: string;
  }>;
  skills: {
    technical: string[];
    languages: Array<{
      name: string;
      level: string;
    }>;
    soft: string[];
  };
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
    duration: string;
  }>;
  certifications: Array<{
    name: string;
    issuer: string;
    date: string;
  }>;
}

interface SectionVisibility {
  id: string;
  type: string;
  title: string;
  isVisible: boolean;
  order: number;
}

interface ResumeBuilderProps {
  jobId: string;
  sessionId: string;
  onClose: () => void;
  resumeData?: ResumeData; // AI 분석된 데이터
  onTemplateSelected?: (templateId: string, previewHtml: string) => void;
}

export function ResumeBuilder({ jobId, sessionId, onClose, resumeData, onTemplateSelected }: ResumeBuilderProps) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'sample' | 'analyzed' | null>(null);
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [sectionVisibility, setSectionVisibility] = useState<SectionVisibility[]>([]);
  const [showSectionControls, setShowSectionControls] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchTemplates();
    initializeSectionVisibility();
  }, []);

  useEffect(() => {
    if (selectedTemplateId) {
      generatePreview();
    }
  }, [selectedTemplateId]);

  const fetchTemplates = async () => {
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://gaedjp6bil.execute-api.ap-northeast-2.amazonaws.com/prod';
      const response = await fetch(`${API_BASE_URL}/templates`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch templates');
      }

      const result = await response.json();
      if (result.success && result.data) {
        setTemplates(result.data);
        // 첫 번째 템플릿을 기본 선택
        if (result.data.length > 0) {
          setSelectedTemplateId(result.data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      setError('템플릿을 불러오는 중 오류가 발생했습니다.');
    }
  };

  const generatePreview = async () => {
    if (!selectedTemplateId) return;

    try {
      setIsLoadingPreview(true);
      console.log('Generating preview for template:', selectedTemplateId);
      
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://gaedjp6bil.execute-api.ap-northeast-2.amazonaws.com/prod';
      
      // sessionId와 jobId가 있으면 실제 분석 데이터를 사용, 없으면 샘플 데이터 사용
      const queryParams = new URLSearchParams();
      if (sessionId && jobId) {
        queryParams.append('sessionId', sessionId);
        queryParams.append('jobId', jobId);
      }
      
      const previewUrl = queryParams.toString() ? 
        `${API_BASE_URL}/templates/${selectedTemplateId}/preview?${queryParams}` : 
        `${API_BASE_URL}/templates/${selectedTemplateId}/preview`;
      
      console.log('Preview URL:', previewUrl);
      
      const response = await fetch(previewUrl);
      
      if (!response.ok) {
        throw new Error('Failed to generate preview');
      }

      const result = await response.json();
      console.log('Preview API result:', result);
      
      if (result.success && result.data) {
        // API에서 반환된 HTML과 CSS 사용
        const fullHtml = `
          <style>
            ${result.data.css}
            
            /* 추가 스타일 - 새로운 섹션들을 위한 스타일 */
            .achievement-item, .honor-tag, .cert-credential, .cert-expired, 
            .skill-category, .project-url {
              margin-bottom: 10px;
            }
            
            .honor-tag {
              background-color: #f0f8ff;
              color: #1e40af;
              padding: 2px 6px;
              border-radius: 4px;
              font-size: 12px;
              margin-right: 8px;
            }
            
            .cert-expired {
              color: #dc2626;
              font-weight: bold;
              font-size: 12px;
            }
            
            .cert-credential a {
              color: #2563eb;
              text-decoration: underline;
            }
            
            .achievement-item {
              border-left: 3px solid #10b981;
              padding-left: 15px;
              margin-bottom: 15px;
            }
            
            .skill-category {
              margin-bottom: 20px;
            }
            
            .skill-category h3 {
              font-size: 16px;
              color: #374151;
              margin-bottom: 8px;
            }
            
            .project-url a {
              color: #2563eb;
              text-decoration: none;
              font-size: 14px;
            }
            
            .project-url a:hover {
              text-decoration: underline;
            }
          </style>
          ${result.data.html}
        `;
        setPreviewHtml(fullHtml);
        
        // 데이터 소스 정보 설정
        if (result.data.dataSource) {
          setDataSource(result.data.dataSource);
          console.log('Preview data source:', result.data.dataSource);
          
          if (result.data.warning) {
            setPreviewWarning(result.data.warning);
            console.warn('Preview warning:', result.data.warning);
          } else {
            setPreviewWarning(null);
          }
        }
      }
    } catch (error) {
      console.error('Error generating preview:', error);
      setPreviewHtml('<div class="p-4 text-red-600">미리보기를 생성할 수 없습니다.</div>');
    } finally {
      setIsLoadingPreview(false);
    }
  };

  // 섹션 가시성 초기화 (실제 데이터에서 추출)
  const initializeSectionVisibility = (analysisResult?: any) => {
    const defaultSections: SectionVisibility[] = [
      { id: 'personal_info', type: 'personal_info', title: '개인정보', isVisible: true, order: 0 },
      { id: 'summary', type: 'summary', title: '요약', isVisible: true, order: 1 },
      { id: 'experience', type: 'experience', title: '경력', isVisible: true, order: 2 },
      { id: 'education', type: 'education', title: '교육', isVisible: true, order: 3 },
      { id: 'skills', type: 'skills', title: '기술', isVisible: true, order: 4 },
      { id: 'projects', type: 'projects', title: '프로젝트', isVisible: true, order: 5 },
      { id: 'certifications', type: 'certifications', title: '자격증', isVisible: true, order: 6 },
    ];

    // TODO: 실제 분석 결과가 있으면 해당 섹션들로 초기화
    setSectionVisibility(defaultSections);
  };

  // 섹션 가시성 토글
  const toggleSectionVisibility = (sectionId: string) => {
    setSectionVisibility(prev => 
      prev.map(section => 
        section.id === sectionId 
          ? { ...section, isVisible: !section.isVisible }
          : section
      )
    );
    
    // 섹션 가시성 변경 후 미리보기 재생성
    setTimeout(() => generatePreview(), 100);
  };

  const handleSelectTemplate = () => {
    if (!selectedTemplateId || !previewHtml) return;
    
    if (onTemplateSelected) {
      onTemplateSelected(selectedTemplateId, previewHtml);
    }
    onClose();
  };

  const handleDownloadPDF = async () => {
    if (!previewRef.current || !selectedTemplateId) return;

    try {
      setIsGenerating(true);
      setError(null);

      // 미리보기 영역 크기를 A4에 맞춰 조정
      const element = previewRef.current;
      const originalStyle = element.style.cssText;
      
      // A4 비율에 맞는 임시 스타일 적용 (210mm x 297mm = 794px x 1123px at 96dpi)
      element.style.cssText = `
        width: 794px !important;
        max-width: 794px !important;
        min-height: auto !important;
        padding: 40px !important;
        margin: 0 !important;
        background: white !important;
        font-size: 14px !important;
        line-height: 1.5 !important;
      `;

      // 렌더링이 완료되도록 잠시 대기
      await new Promise(resolve => setTimeout(resolve, 500));

      // 캔버스로 캡처 (고화질)
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: 794,
        height: element.scrollHeight,
        windowWidth: 794,
        windowHeight: element.scrollHeight,
      });

      // 원래 스타일 복원
      element.style.cssText = originalStyle;

      // PDF 생성
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pageWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const margin = 10; // 10mm 여백
      const contentWidth = pageWidth - (margin * 2);
      const contentHeight = pageHeight - (margin * 2);
      
      // 이미지 비율 계산
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = imgWidth / imgHeight;
      
      // PDF에 맞는 크기 계산
      let pdfImageWidth = contentWidth;
      let pdfImageHeight = contentWidth / ratio;
      
      // 높이가 페이지를 초과하면 너비 기준으로 조정
      if (pdfImageHeight > contentHeight) {
        pdfImageHeight = contentHeight;
        pdfImageWidth = contentHeight * ratio;
      }
      
      // 페이지 분할이 필요한지 확인
      const totalPages = Math.ceil(pdfImageHeight / contentHeight);
      
      for (let pageNum = 0; pageNum < totalPages; pageNum++) {
        if (pageNum > 0) {
          pdf.addPage();
        }
        
        // 각 페이지에 해당하는 이미지 부분 추가
        const yPosition = -(pageNum * contentHeight);
        
        pdf.addImage(
          imgData, 
          'PNG', 
          margin, 
          margin + yPosition, 
          pdfImageWidth, 
          pdfImageHeight,
          undefined,
          'FAST'
        );
      }

      // PDF 다운로드
      pdf.save('resume.pdf');

    } catch (error) {
      console.error('PDF generation failed:', error);
      setError(error instanceof Error ? error.message : 'PDF 생성에 실패했습니다.');
    } finally {
      setIsGenerating(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'modern': return 'bg-blue-100 text-blue-800';
      case 'classic': return 'bg-green-100 text-green-800';
      case 'minimal': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'modern': return '💼';
      case 'classic': return '📋';
      case 'minimal': return '✨';
      default: return '📄';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl h-full max-h-[95vh] flex flex-col overflow-hidden">
        {/* 상단: 미리보기 영역 */}
        <div className="flex-1 flex flex-col">
          {/* 헤더 */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Resume Preview</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          {/* 미리보기 헤더 */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h3 className="text-lg font-semibold text-gray-900">Preview</h3>
                {isLoadingPreview && (
                  <div className="flex items-center text-gray-500">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mr-2" />
                    Generating...
                  </div>
                )}
                {dataSource && (
                  <div className="flex items-center space-x-2">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                      dataSource === 'analyzed' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {dataSource === 'analyzed' ? '실제 데이터' : '샘플 데이터'}
                    </div>
                    {previewWarning && (
                      <div className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800" 
                           title={previewWarning}>
                        ⚠️ Fallback
                      </div>
                    )}
                  </div>
                )}
                
                {/* 섹션 컨트롤 토글 버튼 */}
                {dataSource === 'analyzed' && (
                  <button
                    onClick={() => setShowSectionControls(!showSectionControls)}
                    className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                  >
                    섹션 설정
                  </button>
                )}
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <span>100%</span>
                </div>
                
                {error && (
                  <div className="text-red-600 text-sm">{error}</div>
                )}
                
                <button
                  onClick={handleSelectTemplate}
                  disabled={!selectedTemplateId}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  이 템플릿 선택하기
                </button>
              </div>
            </div>
          </div>

          {/* 섹션 컨트롤 패널 */}
          {showSectionControls && sectionVisibility.length > 0 && (
            <div className="p-4 bg-gray-50 border-b border-gray-200">
              <div className="flex flex-wrap gap-2">
                {sectionVisibility.map((section) => (
                  <label key={section.id} className="flex items-center space-x-2 text-sm">
                    <input
                      type="checkbox"
                      checked={section.isVisible}
                      onChange={() => toggleSectionVisibility(section.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className={section.isVisible ? 'text-gray-900' : 'text-gray-500'}>
                      {section.title}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* 미리보기 컨텐츠 */}
          <div className="flex-1 p-6 bg-gray-50 overflow-y-auto">
            <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-lg overflow-hidden">
              {isLoadingPreview ? (
                <div className="h-96 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-8 h-8 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">미리보기를 생성하는 중...</p>
                  </div>
                </div>
              ) : previewHtml ? (
                <div 
                  ref={previewRef}
                  className="p-8"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              ) : (
                <div className="h-96 flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>템플릿을 선택하면 미리보기가 표시됩니다</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 하단: 템플릿 선택 영역 */}
        <div className="border-t border-gray-200 bg-white flex-shrink-0">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Templates</h3>
            <div className="flex space-x-4 overflow-x-auto pb-2 max-h-40">
              {templates.map((template) => (
                <motion.div
                  key={template.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`flex-shrink-0 w-48 h-32 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    selectedTemplateId === template.id
                      ? 'border-blue-500 shadow-lg'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => setSelectedTemplateId(template.id)}
                >
                  <div className="h-full p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 text-sm truncate">{template.name}</h4>
                        <span className="text-lg">{getCategoryIcon(template.category)}</span>
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-2 mb-2">{template.description}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(template.category)}`}>
                        {template.category}
                      </span>
                      {selectedTemplateId === template.id && (
                        <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}