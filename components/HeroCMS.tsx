
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { 
  Plus, Trash2, Edit2, Copy, GripVertical, Eye, EyeOff, Save, X, 
  Monitor, Smartphone, AlertCircle, Info, ChevronRight, Layout, Menu,
  Upload, CheckCircle2
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { HeroSlide } from '../types';
import { getDirectDriveUrl, isVideoUrl } from '../lib/heroUtils';
import { compressImageToWebp, formatByteSize } from '../lib/imageCompression';
import { setCachedImage, removeCachedImage } from '../lib/imageCache';

interface HeroCMSProps {
  heroDimensions: { width: number; height: number };
}

// --- COMPONENTE DE UPLOAD E CONVERSÃO BASE64 PARA HERO SLIDES ---
interface HeroSlideImageUploaderProps {
  currentImage?: string;
  onImageChange: (base64: string) => void;
  title?: string;
  description?: string;
  recommendedRatio?: string;
  badgeLabel?: string;
  aspectClass?: string;
  icon?: React.ReactNode;
}

const HeroSlideImageUploader: React.FC<HeroSlideImageUploaderProps> = ({
  currentImage,
  onImageChange,
  title,
  description,
  recommendedRatio,
  badgeLabel,
  aspectClass,
  icon,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [fileMeta, setFileMeta] = useState<{ name: string; size: string; wasCompressed: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleProcessFile = async (file: File) => {
    setErrorMessage(null);
    setSuccessNotice(null);

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setErrorMessage('Formato inválido! Selecione uma imagem PNG, JPG, JPEG ou WEBP.');
      return;
    }

    setIsProcessing(true);

    try {
      const isVertical = Boolean(aspectClass?.includes('9/16') || badgeLabel?.toLowerCase().includes('vertical'));
      
      // Compressão Inteligente Pré-Upload via Canvas (máx 1920px horizontal, 1080px vertical, formato WebP a 0.7)
      const result = await compressImageToWebp(file, {
        isVertical,
        maxWidth: isVertical ? 1080 : 1920,
        maxHeight: isVertical ? 1920 : 1080,
        quality: 0.7,
      });

      onImageChange(result.base64);
      setFileMeta({
        name: file.name,
        size: `${formatByteSize(result.compressedBytes)} (original: ${formatByteSize(result.originalBytes)}) • -${result.reductionPercentage}%`,
        wasCompressed: true,
      });
      setSuccessNotice(`Imagem otimizada com Canvas para ${result.format.toUpperCase()} (${result.width}x${result.height}px, ${formatByteSize(result.compressedBytes)}). Redução de ${result.reductionPercentage}%!`);
    } catch (err: any) {
      console.error('Erro no processamento da imagem do slide:', err);
      setErrorMessage(err?.message || 'Falha ao processar arquivo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleProcessFile(e.target.files[0]);
    }
  };

  const handleRemoveImage = () => {
    onImageChange('');
    setFileMeta(null);
    setSuccessNotice(null);
    setErrorMessage(null);
  };

  const hasImage = Boolean(currentImage && currentImage.trim().length > 0);
  const isBase64 = Boolean(currentImage && currentImage.startsWith('data:image/'));

  return (
    <div className="space-y-4">
      {/* Upload Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-brand-neon bg-brand-neon/10 scale-[1.01]'
            : 'border-white/20 hover:border-brand-neon/60 bg-white/5 hover:bg-white/10'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-brand-neon/10 border border-brand-neon/30 flex items-center justify-center text-brand-neon">
            {icon || <Upload className="w-6 h-6" />}
          </div>
          <div>
            <p className="text-sm font-bold text-white">
              {isProcessing ? 'Convertendo imagem em Base64...' : (title || 'Clique para selecionar imagem ou arraste aqui')}
            </p>
            <p className="text-[11px] text-white/50 mt-0.5">
              {description || 'PNG, JPG, JPEG, WEBP • Limite: 1.5 MB (com compressão automática)'}
              {recommendedRatio && (
                <span className="block text-brand-neon/90 font-semibold mt-0.5">
                  Proporção sugerida: {recommendedRatio}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="mt-1 px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white transition-all pointer-events-none"
          >
            Escolher Arquivo
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {errorMessage && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-2 text-red-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successNotice && (
        <div className="p-3 bg-brand-neon/10 border border-brand-neon/30 rounded-xl flex items-center gap-2 text-brand-neon text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Image Preview */}
      {hasImage && (
        <div className="bg-black/60 border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/60 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-brand-neon" />
              {badgeLabel || 'Prévia da Imagem'}
            </span>
            <span
              className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                isBase64
                  ? 'bg-brand-neon/15 text-brand-neon border-brand-neon/40'
                  : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40'
              }`}
            >
              {isBase64 ? 'Base64 Pronta' : 'URL Legada'}
            </span>
          </div>

          <div className={`relative w-full ${aspectClass || 'aspect-[16/9]'} rounded-xl overflow-hidden border border-white/20 bg-black flex items-center justify-center`}>
            <img
              src={currentImage}
              alt="Prévia do Slide"
              className="w-full h-full object-cover"
              onError={() => {
                setErrorMessage('Não foi possível exibir a imagem.');
              }}
            />
          </div>

          {fileMeta && (
            <div className="text-[10px] text-white/60 bg-white/5 p-2 rounded-xl border border-white/10 flex items-center justify-between">
              <span className="truncate max-w-[200px]">{fileMeta.name}</span>
              <span className="font-semibold text-brand-neon shrink-0">{fileMeta.size}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleRemoveImage}
              className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-[10px] font-bold flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remover</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
            >
              <Upload className="w-3 h-3" />
              <span>Trocar Arquivo</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface ReorderSlideCardProps {
  slide: HeroSlide;
  index: number;
  onEdit: (slide: HeroSlide) => void;
  onDelete: (id: string) => void;
  onDuplicate: (slide: HeroSlide) => void;
  onToggleActive: (id: string, currentStatus: boolean) => void;
}

const ReorderSlideCard: React.FC<ReorderSlideCardProps> = ({ 
  slide, 
  index,
  onEdit, 
  onDelete, 
  onDuplicate, 
  onToggleActive 
}) => {
  return (
    <Reorder.Item 
      id={slide.id}
      value={slide}
      whileDrag={{
        scale: 1.03,
        boxShadow: "0px 16px 32px rgba(0, 0, 0, 0.65), 0px 4px 12px rgba(0, 0, 0, 0.4)",
        zIndex: 50,
        cursor: "grabbing",
      }}
      transition={{ duration: 0.15 }}
      className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 group select-none touch-none cursor-grab active:cursor-grabbing hover:border-brand-neon/40 hover:bg-[#202020] transition-colors relative"
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'none',
      }}
    >
      <div className="flex items-center gap-4 w-full sm:w-auto flex-1 min-w-0 pointer-events-none select-none">
        <div className="text-white/30 group-hover:text-brand-neon transition-colors shrink-0">
          <GripVertical size={20} />
        </div>

        <div className="w-20 h-14 bg-black rounded-lg overflow-hidden border border-white/5 shrink-0 flex items-center justify-center">
          {slide.url_base64_horizontal || slide.url_base64 || slide.image_desktop_url ? (
            isVideoUrl(slide.url_base64_horizontal || slide.url_base64 || slide.image_desktop_url) ? (
              <video src={slide.url_base64_horizontal || slide.url_base64 || getDirectDriveUrl(slide.image_desktop_url)} className="w-full h-full object-cover" muted />
            ) : (
              <img src={slide.url_base64_horizontal || slide.url_base64 || getDirectDriveUrl(slide.image_desktop_url)} alt="" className="w-full h-full object-cover" />
            )
          ) : (
            <Layout size={16} className="text-white/20" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="bg-brand-neon/20 text-brand-neon px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider">
               Slide #{index + 1}
            </span>
            {slide.url_base64 && (
              <span className="bg-white/10 text-white/70 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider">
                Vertical
              </span>
            )}
            {slide.url_base64_horizontal && (
              <span className="bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider">
                Desktop 16:9
              </span>
            )}
            <h4 className="text-sm font-bold text-white truncate uppercase tracking-tight leading-none">{slide.title || 'Sem Título'}</h4>
          </div>
          <p className="text-[10px] text-white/40 truncate uppercase tracking-widest">{slide.subtitle || 'Sem Subtítulo'}</p>
        </div>
      </div>

      <div 
        className="flex items-center gap-2 w-full sm:w-auto justify-end sm:justify-start border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0 shrink-0 relative z-10"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleActive(slide.id, slide.is_active);
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${slide.is_active ? 'bg-brand-neon/10 text-brand-neon' : 'bg-white/5 text-white/20 hover:text-white'}`}
          title={slide.is_active ? 'Ativo' : 'Inativo'}
        >
          {slide.is_active ? <Eye size={16} /> : <EyeOff size={16} />}
        </button>
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(slide);
          }} 
          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
          title="Editar"
        >
          <Edit2 size={16} />
        </button>
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(slide);
          }} 
          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
          title="Duplicar"
        >
          <Copy size={16} />
        </button>
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(slide.id);
          }} 
          className="w-10 h-10 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 transition-colors"
          title="Excluir"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </Reorder.Item>
  );
};

export const HeroCMS: React.FC<HeroCMSProps> = ({ heroDimensions }) => {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [showHorizontalImage, setShowHorizontalImage] = useState(false);
  const [showExternalPreview, setShowExternalPreview] = useState(false);
  const [previewSnapshot, setPreviewSnapshot] = useState<HeroSlide | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  // Sincroniza o toggle de imagem horizontal quando um slide é aberto para edição
  useEffect(() => {
    if (editingSlide) {
      setShowHorizontalImage(Boolean(editingSlide.url_base64_horizontal && editingSlide.url_base64_horizontal.trim().length > 0));
    } else {
      setShowHorizontalImage(false);
    }
  }, [editingSlide?.id]);

  const fetchSlides = async () => {
    const { data } = await supabase
      .from('hero_slides')
      .select('*')
      .order('order', { ascending: true });
    if (data) {
      const normalized = data.map((s: any) => ({
        ...s,
        url_base64: s.url_base64 || s.redirect_url || s.image_desktop_url || '',
        url_base64_horizontal: s.url_base64_horizontal || '',
        image_desktop_url: s.url_base64_horizontal || s.url_base64 || s.image_desktop_url || s.redirect_url || '',
      }));
      setSlides(normalized);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSlides();
  }, []);

  const handleReorder = async (newOrder: HeroSlide[]) => {
    // 1. Atualização otimista imediata no frontend (60 FPS)
    setSlides(newOrder);

    // 2. Persistência assíncrona em background no Supabase
    try {
      const updates = newOrder.map((slide: HeroSlide, idx: number) => ({
        id: slide.id,
        order: idx
      }));

      await Promise.all(
        updates.map(u => 
          supabase.from('hero_slides').update({ order: u.order }).eq('id', u.id)
        )
      );
    } catch (err) {
      console.error("Erro ao reordenar slides no Supabase:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Deseja realmente excluir este slide?")) {
      await supabase.from('hero_slides').delete().eq('id', id);
      removeCachedImage(`hero_slide_${id}`);
      removeCachedImage(`hero_slide_h_${id}`);
      fetchSlides();
    }
  };

  const handleDuplicate = async (slide: HeroSlide) => {
    const { id, created_at, updated_at, redirect_url, ...rest } = slide;
    const slideData: any = {
      ...rest,
      title: `${rest.title} (Cópia)`,
      order: slides.length,
      url_base64: slide.url_base64 || slide.image_desktop_url || '',
      url_base64_horizontal: slide.url_base64_horizontal || '',
      image_desktop_url: slide.url_base64_horizontal || slide.url_base64 || slide.image_desktop_url || '',
    };
    const { data } = await supabase
      .from('hero_slides')
      .insert([slideData])
      .select();
    if (data && data[0]) {
      if (slideData.url_base64) setCachedImage(`hero_slide_${data[0].id}`, slideData.url_base64);
      if (slideData.url_base64_horizontal) setCachedImage(`hero_slide_h_${data[0].id}`, slideData.url_base64_horizontal);
    }
    if (data) fetchSlides();
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    await supabase.from('hero_slides').update({ is_active: !currentStatus }).eq('id', id);
    fetchSlides();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;
    setIsSaving(true);

    try {
      const { id, redirect_url, ...rest } = editingSlide;
      const verticalImage = editingSlide.url_base64 || editingSlide.image_desktop_url || '';
      const horizontalImage = showHorizontalImage ? (editingSlide.url_base64_horizontal || '') : '';

      const slideData: any = {
        ...rest,
        url_base64: verticalImage,
        url_base64_horizontal: horizontalImage,
        image_desktop_url: horizontalImage || verticalImage,
      };

      if (editingSlide.id.startsWith('new_')) {
        const { data: inserted } = await supabase.from('hero_slides').insert([{ ...slideData, order: slides.length }]).select();
        if (inserted && inserted[0]) {
          const newId = inserted[0].id;
          if (verticalImage) setCachedImage(`hero_slide_${newId}`, verticalImage);
          if (horizontalImage) setCachedImage(`hero_slide_h_${newId}`, horizontalImage);
        }
      } else {
        await supabase.from('hero_slides').update(slideData).eq('id', editingSlide.id);
        if (verticalImage) setCachedImage(`hero_slide_${editingSlide.id}`, verticalImage);
        if (horizontalImage) setCachedImage(`hero_slide_h_${editingSlide.id}`, horizontalImage);
      }
      setEditingSlide(null);
      fetchSlides();
    } catch (err) {
      console.error("Erro ao salvar:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateNew = () => {
    setEditingSlide({
      id: `new_${Date.now()}`,
      title: '',
      subtitle: '',
      link: '',
      url_base64: '',
      url_base64_horizontal: '',
      image_desktop_url: '',
      image_mobile_url: '',
      use_mobile_image: false,
      order: slides.length,
      is_active: true
    });
    setShowHorizontalImage(false);
  };

  const gcd = (a: number, b: number): number => {
    return b === 0 ? a : gcd(b, a % b);
  };

  const detectRatio = (w: number, h: number) => {
    if (w === 0 || h === 0) return "Desconhecida";
    const common = gcd(Math.round(w), Math.round(h));
    const rw = Math.round(w / common);
    const rh = Math.round(h / common);
    return `${rw}:${rh}`;
  };

  const idealDesktop = {
    width: Math.max(1920, Math.round(heroDimensions.width)),
    height: Math.max(720, Math.round(heroDimensions.height))
  };

  const idealMobile = {
    width: 1080,
    height: Math.round(1080 * (heroDimensions.height / heroDimensions.width))
  };

  return (
    <div className="space-y-12">
      {/* Header Info CMS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-6 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-[10px] uppercase font-bold text-white/30 tracking-[0.3em] mb-2">Monitor de Renderização</h3>
              <p className="text-2xl font-display uppercase text-white">Seção HERO</p>
            </div>
            <div className="bg-brand-neon p-3 rounded-2xl text-black">
              <Monitor size={24} />
            </div>
          </div>
          
          <div className="space-y-4">
             <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-3">
                <div className="flex items-center gap-2 text-brand-neon">
                  <Layout size={14} />
                  <span className="text-[10px] font-black uppercase tracking-wider">Dimensões Reais</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest mb-1">Largura</p>
                    <p className="text-xl font-mono text-white">{Math.round(heroDimensions.width)}px</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest mb-1">Altura</p>
                    <p className="text-xl font-mono text-white">{Math.round(heroDimensions.height)}px</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/5">
                   <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest mb-1">Proporção Detectada</p>
                   <p className="text-xl font-mono text-brand-neon">{detectRatio(heroDimensions.width, heroDimensions.height)}</p>
                </div>
             </div>

             <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20 flex gap-4">
                <Info size={20} className="text-blue-500 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-white uppercase tracking-tight leading-none pt-1">Dimensões Ideais</p>
                  <p className="text-[10px] text-white/50 leading-relaxed uppercase">
                    Desktop: <span className="text-white">{idealDesktop.width}x{idealDesktop.height}px</span><br/>
                    Mobile: <span className="text-white">{idealMobile.width}x{idealMobile.height}px</span>
                  </p>
                </div>
             </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-6 relative overflow-hidden flex flex-col">
           <h3 className="text-[10px] uppercase font-bold text-white/30 tracking-[0.3em] mb-2">Dica Profissional</h3>
           <div className="flex-1 flex flex-col justify-center gap-4">
              <div className="p-5 bg-orange-500/10 border border-orange-500/20 rounded-2xl space-y-3">
                 <div className="flex items-center gap-2 text-orange-500">
                    <AlertCircle size={20} />
                    <span className="text-sm font-black uppercase tracking-widest">Área Segura</span>
                 </div>
                 <p className="text-xs text-white/60 leading-relaxed uppercase">
                    Mantenha textos e logotipos centralizados. Evite as bordas extremas para garantir visualização perfeita em todos os dispositivos.
                 </p>
              </div>
           </div>
           <button onClick={handleCreateNew} className="w-full bg-brand-neon text-black font-black uppercase py-4 rounded-xl flex items-center justify-center gap-2 text-xs tracking-[0.2em] shadow-xl hover:bg-brand-neon/90 transition-all active:scale-95">
              <Plus size={18} /> Novo Slide
           </button>
        </div>
      </div>

      {/* Slide List */}
      <div className="bg-[#0f0f0f] border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="p-6 md:p-8 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold uppercase tracking-[0.2em]">Meus Slides</h3>
            <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] text-white/50 font-bold">{slides.length}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setPreviewMode('desktop')} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${previewMode === 'desktop' ? 'bg-brand-neon text-black' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}>
              <Monitor size={18} />
            </button>
            <button onClick={() => setPreviewMode('mobile')} className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${previewMode === 'mobile' ? 'bg-brand-neon text-black' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}>
              <Smartphone size={18} />
            </button>
          </div>
        </div>

        <div className="p-6 md:p-8">
          <Reorder.Group 
            axis="y" 
            values={slides} 
            onReorder={handleReorder}
            className="space-y-3 select-none"
          >
            {slides.map((slide, index) => (
              <ReorderSlideCard 
                key={slide.id} 
                slide={slide} 
                index={index}
                onEdit={setEditingSlide}
                onDelete={handleDelete}
                onDuplicate={handleDuplicate}
                onToggleActive={handleToggleActive}
              />
            ))}
            {slides.length === 0 && !loading && (
               <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
                  <Layout size={40} className="mx-auto text-white/10 mb-4" />
                  <p className="text-white/20 uppercase font-bold tracking-widest text-xs">Nenhum slide cadastrado</p>
               </div>
            )}
          </Reorder.Group>
        </div>
      </div>

      {/* Slide Editor Modal */}
      <AnimatePresence>
        {editingSlide && (
          // ... (existing modal code)
          <div className="fixed inset-0 z-[1000] flex items-center justify-center md:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingSlide(null)} className="absolute inset-0 bg-black/90 backdrop-blur-md" />
            <motion.div 
              initial={{ y: 50, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              exit={{ y: 50, opacity: 0 }} 
              className="relative bg-[#0d0d0d] border md:border-white/10 w-full md:max-w-2xl h-full md:h-auto md:max-h-[90vh] md:rounded-[2.5rem] overflow-hidden flex flex-col"
            >
              <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar">
                <div className="flex justify-between items-start mb-8 pt-4 md:pt-0">
                   <h2 className="text-2xl font-display uppercase text-white leading-tight">Configurar <br/><span className="text-brand-neon">Slide</span></h2>
                   <button onClick={() => setEditingSlide(null)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors"><X size={20} /></button>
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                   <div className="space-y-2">
                      <label className="text-[10px] uppercase font-bold text-white/40 tracking-widest ml-2 block">Título Principal</label>
                      <input 
                        type="text" 
                        value={editingSlide.title} 
                        onChange={(e) => setEditingSlide({...editingSlide, title: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-brand-neon transition-all"
                        placeholder="Ex: FOTOS DO CONGRESSO"
                      />
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] uppercase font-bold text-white/40 tracking-widest ml-2 block">Subtítulo / Botão</label>
                      <input 
                        type="text" 
                        value={editingSlide.subtitle} 
                        onChange={(e) => setEditingSlide({...editingSlide, subtitle: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-brand-neon transition-all"
                        placeholder="Ex: CLIQUE AQUI"
                      />
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] uppercase font-bold text-white/40 tracking-widest ml-2 block">Link de Destino / Ação (Opcional)</label>
                      <input 
                        type="text" 
                        value={editingSlide.link} 
                        onChange={(e) => setEditingSlide({...editingSlide, link: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-brand-neon transition-all"
                        placeholder="Ex: /lidera, /biblia ou https://..."
                      />
                      <p className="text-[10px] text-white/30 ml-2">Define para onde o usuário será direcionado ao clicar no slide ou botão.</p>
                   </div>

                   <div className="pt-4 border-t border-white/5 space-y-6">
                      {/* Campo 1: Imagem Vertical / Mobile */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] uppercase font-bold text-brand-neon tracking-widest ml-2 flex items-center gap-1.5">
                            <Smartphone size={14} /> Imagem Vertical (Padrão / Mobile)
                          </label>
                          <span className="text-[9px] uppercase font-bold px-2 py-0.5 bg-brand-neon/10 text-brand-neon rounded-full border border-brand-neon/20">
                            Principal
                          </span>
                        </div>
                        <p className="text-[11px] text-white/40 ml-2">
                          Utilizada em smartphones e também servirá como fallback para computadores caso uma versão horizontal não seja fornecida.
                        </p>
                        
                        <HeroSlideImageUploader
                          title="Anexar Imagem Vertical (Mobile)"
                          description="PNG, JPG, JPEG, WEBP • Limite: 1.5 MB"
                          recommendedRatio="9:16 ou vertical (ex: 1080x1920)"
                          badgeLabel="Prévia Vertical / Mobile"
                          aspectClass="aspect-[9/16] max-h-[300px] mx-auto"
                          icon={<Smartphone className="w-6 h-6 text-brand-neon" />}
                          currentImage={editingSlide.url_base64 || editingSlide.image_desktop_url}
                          onImageChange={(base64) => {
                            setEditingSlide(prev => prev ? ({
                              ...prev,
                              url_base64: base64,
                              image_desktop_url: prev.url_base64_horizontal || base64,
                            }) : null);
                          }}
                        />
                      </div>

                      {/* Pergunta / Toggle: Adicionar versão horizontal para Desktop */}
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 transition-all hover:border-brand-neon/30">
                        <div className="flex items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <Monitor size={16} className="text-brand-neon" />
                              <span className="text-xs font-bold uppercase tracking-wider text-white">
                                Deseja adicionar uma versão de imagem horizontal para Desktop?
                              </span>
                            </div>
                            <p className="text-[11px] text-white/50">
                              Exibe uma arte horizontal panorâmica (16:9) em telas grandes, melhorando o enquadramento em computadores.
                            </p>
                          </div>

                          <button 
                            type="button"
                            onClick={() => {
                              const nextState = !showHorizontalImage;
                              setShowHorizontalImage(nextState);
                              if (!nextState) {
                                setEditingSlide(prev => prev ? ({ ...prev, url_base64_horizontal: '' }) : null);
                              }
                            }}
                            className={`w-12 h-6 rounded-full relative transition-colors shrink-0 ${showHorizontalImage ? 'bg-brand-neon' : 'bg-white/15'}`}
                            role="switch"
                            aria-checked={showHorizontalImage}
                          >
                            <motion.div 
                              animate={{ x: showHorizontalImage ? 24 : 2 }} 
                              transition={{ type: "spring", stiffness: 500, damping: 30 }}
                              className="w-5 h-5 bg-white rounded-full shadow-md absolute top-0.5" 
                            />
                          </button>
                        </div>

                        {/* Campo 2: Imagem Horizontal / Desktop (Expandido condicionalmente) */}
                        <AnimatePresence>
                          {showHorizontalImage && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25 }}
                              className="pt-4 mt-4 border-t border-white/10 space-y-3 overflow-hidden"
                            >
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] uppercase font-bold text-cyan-400 tracking-widest flex items-center gap-1.5">
                                  <Monitor size={14} /> Imagem Horizontal (Exclusiva Desktop)
                                </label>
                                <span className="text-[9px] uppercase font-bold px-2 py-0.5 bg-cyan-500/10 text-cyan-400 rounded-full border border-cyan-500/20">
                                  Desktop 16:9
                                </span>
                              </div>
                              <p className="text-[11px] text-white/40">
                                Esta imagem será carregada em monitores e computadores (telas a partir de 768px).
                              </p>

                              <HeroSlideImageUploader
                                title="Anexar Imagem Horizontal (Desktop)"
                                description="PNG, JPG, JPEG, WEBP • Limite: 1.5 MB"
                                recommendedRatio="16:9 ou panorâmico (ex: 1920x1080)"
                                badgeLabel="Prévia Horizontal / Desktop"
                                aspectClass="aspect-[16/9]"
                                icon={<Monitor className="w-6 h-6 text-cyan-400" />}
                                currentImage={editingSlide.url_base64_horizontal}
                                onImageChange={(base64) => {
                                  setEditingSlide(prev => prev ? ({
                                    ...prev,
                                    url_base64_horizontal: base64,
                                    image_desktop_url: base64 || prev.url_base64 || '',
                                  }) : null);
                                }}
                              />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button 
                        type="button"
                        onClick={() => {
                          setPreviewSnapshot(editingSlide);
                          setShowExternalPreview(true);
                        }}
                        className="w-full bg-white/10 text-white font-black uppercase py-5 rounded-2xl hover:bg-white/20 transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95"
                      >
                         <Eye size={20} /> Mostrar Prévia
                      </button>
                      <button 
                        disabled={isSaving}
                        type="submit" 
                        className="w-full bg-brand-neon text-black font-black uppercase py-5 rounded-2xl hover:bg-brand-neon/80 transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95 disabled:opacity-50"
                      >
                         {isSaving ? <Save className="animate-spin" /> : <Save size={20} />}
                         Salvar Slide
                      </button>
                   </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hero Preview Modal (Standalone) */}
      <AnimatePresence>
        {showExternalPreview && previewSnapshot && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center md:p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowExternalPreview(false)} className="absolute inset-0 bg-black/95 backdrop-blur-xl" />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }} 
              animate={{ scale: 1, opacity: 1 }} 
              exit={{ scale: 0.9, opacity: 0 }} 
              className="relative w-full md:max-w-6xl h-full md:h-[90vh] flex flex-col items-center justify-center gap-4 md:gap-6"
            >
              {/* Header Controls */}
              <div className="w-full flex flex-col md:flex-row items-center justify-between px-6 py-4 bg-[#111] md:rounded-3xl border-b md:border border-white/10 shrink-0 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="bg-brand-neon p-2 rounded-xl text-black">
                      <Eye size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-black uppercase text-white tracking-widest leading-none">Prévia Real</h3>
                      <p className="text-[10px] text-white/40 uppercase tracking-tight">Simulação de renderização final</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 bg-black/50 p-1 rounded-2xl border border-white/5">
                    <button onClick={() => setPreviewMode('desktop')} className={`px-4 py-2 rounded-xl flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${previewMode === 'desktop' ? 'bg-brand-neon text-black' : 'text-white/40 hover:text-white'}`}>
                        <Monitor size={14} /> Desktop
                    </button>
                    <button onClick={() => setPreviewMode('mobile')} className={`px-4 py-2 rounded-xl flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${previewMode === 'mobile' ? 'bg-brand-neon text-black' : 'text-white/40 hover:text-white'}`}>
                        <Smartphone size={14} /> Mobile
                    </button>
                  </div>

                  <button onClick={() => setShowExternalPreview(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors">
                    <X size={20} />
                  </button>
              </div>

              {/* Real Content Preview */}
              <div className="flex-1 w-full flex items-center justify-center overflow-hidden">
                   <div className={`relative bg-black shadow-[0_0_100px_rgba(204,255,0,0.1)] transition-all duration-500 overflow-hidden border border-white/10 ${previewMode === 'desktop' ? 'w-full h-full' : 'w-[360px] h-full mx-auto rounded-[3rem] border-8 border-[#222]'}`}>
                      
                      {/* SITE MOCK: MARQUEE */}
                      <div className="absolute top-0 left-0 right-0 z-[100] -rotate-1 scale-110 border-b-2 border-black py-2 bg-brand-neon shadow-xl overflow-hidden">
                         <div className="flex whitespace-nowrap font-fun text-xs text-black uppercase tracking-wide">
                            {[...Array(20)].map((_, i) => (
                              <span key={i} className="mx-4 flex items-center gap-2">CONGRESSO UMADEMATS 2027 •</span>
                            ))}
                         </div>
                      </div>

                      {/* SITE MOCK: NAV */}
                      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[80%] z-[110]">
                         <div className="w-full bg-brand-neon rounded-full px-4 py-2 flex items-center justify-between border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)]">
                            <span className="font-display italic text-sm text-black tracking-tight uppercase">UMADEMATS</span>
                            <Menu className="text-black w-4 h-4" />
                         </div>
                      </div>

                      {/* HERO CONTENT */}
                      <div className="absolute inset-0 z-0">
                         {((previewMode === 'desktop' && previewSnapshot.url_base64_horizontal) || previewSnapshot.url_base64 || previewSnapshot.image_desktop_url) ? (
                            isVideoUrl((previewMode === 'desktop' && previewSnapshot.url_base64_horizontal) ? previewSnapshot.url_base64_horizontal : (previewSnapshot.url_base64 || previewSnapshot.image_desktop_url)) ? (
                               <video 
                                 src={(previewMode === 'desktop' && previewSnapshot.url_base64_horizontal) ? previewSnapshot.url_base64_horizontal : (previewSnapshot.url_base64 || getDirectDriveUrl(previewSnapshot.image_desktop_url))} 
                                 className="w-full h-full object-cover" 
                                 autoPlay 
                                 muted 
                                 loop 
                                 playsInline 
                               />
                            ) : (
                               <img 
                                 src={(previewMode === 'desktop' && previewSnapshot.url_base64_horizontal) ? previewSnapshot.url_base64_horizontal : (previewSnapshot.url_base64 || getDirectDriveUrl(previewSnapshot.image_desktop_url))} 
                                 className="w-full h-full object-cover" 
                                 alt="" 
                               />
                            )
                         ) : (
                            <div className="w-full h-full bg-[#0d0d0d] flex items-center justify-center">
                               <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:2rem_2rem]" />
                            </div>
                         )}
                         <div className="absolute inset-0 bg-transparent" />
                      </div>

                      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center">
                         <div className="max-w-4xl space-y-6 flex flex-col items-center">
                            <motion.h4 
                              initial={{ y: 20, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              className={`font-display italic uppercase text-white leading-[0.9] drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)] ${previewMode === 'desktop' ? 'text-[5vw]' : 'text-[10vw]'}`}
                            >
                                {previewSnapshot.title || 'Seu Título Aqui'}
                            </motion.h4>
                            
                            {previewSnapshot.subtitle && (
                              <motion.div 
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.1 }}
                                className={`bg-brand-neon border-[3px] md:border-4 border-black rotate-[2deg] shadow-[6px_6px_0px_rgba(0,0,0,1)] md:shadow-[10px_10px_0px_rgba(0,0,0,1)] ${previewMode === 'desktop' ? 'px-10 py-5' : 'px-6 py-3'}`}
                              >
                                  <span className={`font-fun text-black uppercase leading-none block ${previewMode === 'desktop' ? 'text-[2.5vw]' : 'text-[5.5vw]'}`}>
                                    {previewSnapshot.subtitle}
                                  </span>
                              </motion.div>
                            )}
                         </div>
                      </div>

                      {/* Safe Area Markers In Preview */}
                      <div className="absolute inset-x-8 inset-y-20 border border-brand-neon/20 border-dashed pointer-events-none rounded-3xl" />
                   </div>
              </div>

              {/* Proportion Info Footer */}
              <div className="text-[10px] font-black uppercase text-white/30 tracking-[0.3em] flex items-center gap-6">
                 <div className="flex items-center gap-2">
                    <AlertCircle size={12} className="text-brand-neon" />
                    <span>Área segura respeitada</span>
                 </div>
                 <div className="h-4 w-px bg-white/10" />
                 <span>Proporção {previewMode === 'desktop' ? 'Full Width' : '9:16 Simulado'}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
