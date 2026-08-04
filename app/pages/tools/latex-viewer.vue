<template>
  <div class="latex-generator">
    <h1>LaTeX 公式生成器</h1>
    
    <div class="main-layout">
      <!-- 左侧：编辑与预览区 -->
      <div class="editor-panel">
        <div class="panel input-section">
          <div class="section-header">
            <label>LaTeX 代码</label>
            <div class="actions">
              <button @click="copyLatex" class="action-btn" :class="{ copied }">
                {{ copied ? '已复制' : '复制' }}
              </button>
              <button @click="latexInput = ''" class="action-btn">清空</button>
            </div>
          </div>
          <textarea 
            ref="textareaRef" 
            v-model="latexInput" 
            placeholder="在此输入 LaTeX 代码，或点击下方按钮插入..."
            spellcheck="false"
          ></textarea>
        </div>

        <div class="panel preview-section">
          <label>实时预览</label>
          <div class="preview-box">
            <div v-if="renderedHtml" v-html="renderedHtml"></div>
            <span v-else-if="!latexInput" class="placeholder">公式预览将显示在这里...</span>
          </div>
        </div>
      </div>

      <!-- 右侧：符号面板 -->
      <div class="panel symbols-panel">
        <label>常用符号与公式 (点击插入)</label>
        <div class="symbols-container">
          <div v-for="category in symbolCategories" :key="category.name" class="symbol-category">
            <h3>{{ category.name }}</h3>
            <div class="symbol-grid">
              <button 
                v-for="sym in category.items" 
                :key="sym.latex" 
                @click="insertLatex(sym.latex)"
                :title="sym.latex"
                class="sym-btn"
              >
                {{ sym.name }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, nextTick } from 'vue';

// 引入 KaTeX CDN
useHead({
  link: [
    { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css' }
  ],
  script: [
    { src: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js', defer: true }
  ]
});

const latexInput = ref('E = mc^2');
const renderedHtml = ref('');
const textareaRef = ref(null);
const copied = ref(false);

// 渲染 LaTeX
const renderLatex = () => {
  if (typeof window !== 'undefined' && window.katex) {
    try {
      renderedHtml.value = window.katex.renderToString(latexInput.value, {
        throwOnError: false,
        displayMode: true
      });
    } catch (e) {
      renderedHtml.value = `<span style="color:#f38ba8;">渲染错误: ${e.message}</span>`;
    }
  } else {
    setTimeout(renderLatex, 100);
  }
};

watch(latexInput, renderLatex, { immediate: true });

onMounted(() => {
  renderLatex();
});

// 插入符号到光标位置 (带智能光标定位)
const insertLatex = (latex) => {
  const textarea = textareaRef.value;
  if (!textarea) {
    latexInput.value += latex;
    return;
  }
  
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  
  latexInput.value = text.substring(0, start) + latex + text.substring(end);
  
  nextTick(() => {
    // 智能光标定位：如果插入的内容包含 {}，光标自动进入第一个 {} 内部
    const cursorOffset = latex.indexOf('{}');
    const newPos = start + (cursorOffset !== -1 ? cursorOffset + 1 : latex.length);
    textarea.setSelectionRange(newPos, newPos);
    textarea.focus();
  });
};

// 复制代码
const copyLatex = () => {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(latexInput.value).then(() => {
      copied.value = true;
      setTimeout(() => copied.value = false, 2000);
    });
  }
};

// 符号分类数据
const symbolCategories = [
  {
    name: '基础结构',
    items: [
      { name: '上标 ^{}', latex: '^{}' },
      { name: '下标 _{}', latex: '_{}' },
      { name: '分数', latex: '\\frac{}{}' },
      { name: '根号', latex: '\\sqrt{}' },
      { name: '圆括号', latex: '\\left( \\right)' },
      { name: '方括号', latex: '\\left[ \\right]' },
      { name: '绝对值', latex: '\\left| \\right|' },
    ]
  },
  {
    name: '方程组与对齐',
    items: [
      { name: 'cases (左大括号)', latex: '\\begin{cases} x=1 \\\\ y=2 \\end{cases}' },
      { name: 'aligned (无括号对齐)', latex: '\\begin{aligned} x &= 1 \\\\ y &= 2 \\end{aligned}' },
      { name: '单边左大括号', latex: '\\left\\{ \\begin{aligned} x &= 1 \\\\ y &= 2 \\end{aligned} \\right.' },
      { name: '单边右大括号', latex: '\\left. \\begin{aligned} x &= 1 \\\\ y &= 2 \\end{aligned} \\right\\}' },
      { name: '左对齐 array', latex: '\\begin{array}{l} a \\\\ b \\end{array}' },
      { name: '居中 array', latex: '\\begin{array}{c} a \\\\ b \\end{array}' },
      { name: '右对齐 array', latex: '\\begin{array}{r} a \\\\ b \\end{array}' },
    ]
  },
  {
    name: '空格与排版',
    items: [
      { name: '小空格 \\,', latex: '\\,' },
      { name: '中空格 \\:', latex: '\\:' },
      { name: '大空格 \\;', latex: '\\;' },
      { name: '普通空格 \\ ', latex: '\\ ' },
      { name: 'quad \\quad', latex: '\\quad' },
      { name: '双quad \\qquad', latex: '\\qquad' },
      { name: '换行 \\\\', latex: '\\\\' },
    ]
  },
  {
    name: '数学字体',
    items: [
      { name: '罗马体 \\mathrm', latex: '\\mathrm{}' },
      { name: '斜体 \\mathit', latex: '\\mathit{}' },
      { name: '粗体 \\mathbf', latex: '\\mathbf{}' },
      { name: '无衬线 \\mathsf', latex: '\\mathsf{}' },
      { name: '打字机 \\mathtt', latex: '\\mathtt{}' },
      { name: '花体 \\mathcal', latex: '\\mathcal{}' },
      { name: '黑板粗 \\mathbb', latex: '\\mathbb{}' },
      { name: '哥特体 \\mathfrak', latex: '\\mathfrak{}' },
    ]
  },
  {
    name: '希腊字母',
    items: [
      { name: 'α', latex: '\\alpha' }, { name: 'β', latex: '\\beta' },
      { name: 'γ', latex: '\\gamma' }, { name: 'δ', latex: '\\delta' },
      { name: 'ε', latex: '\\epsilon' }, { name: 'θ', latex: '\\theta' },
      { name: 'λ', latex: '\\lambda' }, { name: 'μ', latex: '\\mu' },
      { name: 'π', latex: '\\pi' }, { name: 'σ', latex: '\\sigma' },
      { name: 'ω', latex: '\\omega' }, { name: 'Δ', latex: '\\Delta' },
      { name: 'Σ', latex: '\\Sigma' }, { name: 'Ω', latex: '\\Omega' },
    ]
  },
  {
    name: '运算与关系',
    items: [
      { name: '±', latex: '\\pm' }, { name: '×', latex: '\\times' },
      { name: '÷', latex: '\\div' }, { name: '·', latex: '\\cdot' },
      { name: '≠', latex: '\\neq' }, { name: '≈', latex: '\\approx' },
      { name: '≤', latex: '\\leq' }, { name: '≥', latex: '\\geq' },
      { name: '≡', latex: '\\equiv' }, { name: '∝', latex: '\\propto' },
      { name: '∞', latex: '\\infty' },
    ]
  },
  {
    name: '微积分与极限',
    items: [
      { name: '求和', latex: '\\sum_{}^{}' },
      { name: '连乘', latex: '\\prod_{}^{}' },
      { name: '积分', latex: '\\int_{}^{}' },
      { name: '曲线积分', latex: '\\oint' },
      { name: '极限', latex: '\\lim_{}' },
      { name: '偏导', latex: '\\partial' },
      { name: '梯度', latex: '\\nabla' },
    ]
  },
  {
    name: '箭头',
    items: [
      { name: '→', latex: '\\rightarrow' }, { name: '←', latex: '\\leftarrow' },
      { name: '⇒', latex: '\\Rightarrow' }, { name: '⇔', latex: '\\Leftrightarrow' },
      { name: '↦', latex: '\\mapsto' }, { name: '↑', latex: '\\uparrow' },
      { name: '↓', latex: '\\downarrow' },
    ]
  },
  {
    name: '集合与逻辑',
    items: [
      { name: '∈', latex: '\\in' }, { name: '∉', latex: '\\notin' },
      { name: '⊂', latex: '\\subset' }, { name: '⊃', latex: '\\supset' },
      { name: '∪', latex: '\\cup' }, { name: '∩', latex: '\\cap' },
      { name: '∅', latex: '\\emptyset' }, { name: '∀', latex: '\\forall' },
      { name: '∃', latex: '\\exists' }, { name: '¬', latex: '\\neg' },
      { name: '∧', latex: '\\land' }, { name: '∨', latex: '\\lor' },
    ]
  },
  {
    name: '矩阵与向量',
    items: [
      { name: '小括号矩阵', latex: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
      { name: '方括号矩阵', latex: '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}' },
      { name: '行列式', latex: '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}' },
      { name: '向量', latex: '\\vec{}' },
      { name: '实数集', latex: '\\mathbb{R}' },
      { name: '复数集', latex: '\\mathbb{C}' },
      { name: '整数集', latex: '\\mathbb{Z}' },
    ]
  },
  {
    name: '修饰符',
    items: [
      { name: 'hat', latex: '\\hat{}' },
      { name: 'bar', latex: '\\bar{}' },
      { name: 'dot', latex: '\\dot{}' },
      { name: 'tilde', latex: '\\tilde{}' },
      { name: 'overline', latex: '\\overline{}' },
      { name: 'underline', latex: '\\underline{}' },
    ]
  }
];
</script>

<style scoped>
.latex-generator {
  background-color: #1e1e2e;
  color: #cdd6f4;
  padding: 24px;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  min-height: 100vh;
  box-sizing: border-box;
}

h1 {
  color: #89b4fa;
  text-align: center;
  margin: 0 0 24px 0;
  font-size: 1.8rem;
  font-weight: 700;
  letter-spacing: -0.5px;
}

.main-layout {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

@media (max-width: 900px) {
  .main-layout {
    grid-template-columns: 1fr;
  }
}

.panel {
  background: #252536;
  border: 1px solid #313244;
  border-radius: 12px;
  padding: 16px;
}

label {
  display: block;
  color: #a6adc8;
  font-size: 0.85rem;
  margin-bottom: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.section-header label {
  margin-bottom: 0;
}

.actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  background: #313244;
  color: #cdd6f4;
  border: 1px solid #45475a;
  border-radius: 6px;
  padding: 4px 12px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #45475a;
  border-color: #89b4fa;
}

.action-btn.copied {
  background: #a6e3a1;
  color: #1e1e2e;
  border-color: #a6e3a1;
}

textarea {
  width: 100%;
  height: 160px;
  background: #1e1e2e;
  color: #cdd6f4;
  border: 1px solid #313244;
  border-radius: 8px;
  padding: 12px;
  font-family: 'Fira Code', 'Consolas', 'Monaco', monospace;
  font-size: 0.95rem;
  resize: vertical;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.2s;
  line-height: 1.5;
}

textarea:focus {
  border-color: #89b4fa;
  box-shadow: 0 0 0 2px rgba(137, 180, 250, 0.2);
}

.preview-section {
  margin-top: 16px;
}

.preview-box {
  background: #1e1e2e;
  border: 1px solid #313244;
  border-radius: 8px;
  padding: 24px;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow-x: auto;
  font-size: 1.3rem;
}

.preview-box .katex {
  color: #cdd6f4;
}

.preview-box .katex-error {
  color: #f38ba8;
}

.placeholder {
  color: #585b70;
  font-style: italic;
  font-size: 0.9rem;
}

.symbols-panel {
  display: flex;
  flex-direction: column;
  max-height: 85vh;
  position: sticky;
  top: 24px;
}

.symbols-container {
  overflow-y: auto;
  flex: 1;
  padding-right: 8px;
  margin-top: 4px;
}

.symbol-category {
  margin-bottom: 20px;
}

.symbol-category h3 {
  color: #89b4fa;
  font-size: 0.9rem;
  margin: 0 0 10px 0;
  border-bottom: 1px solid #313244;
  padding-bottom: 6px;
  font-weight: 600;
}

.symbol-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sym-btn {
  background: #313244;
  color: #cdd6f4;
  border: 1px solid #45475a;
  border-radius: 6px;
  padding: 6px 12px;
  cursor: pointer;
  font-size: 0.85rem;
  transition: all 0.15s;
  font-family: inherit;
}

.sym-btn:hover {
  background: #45475a;
  border-color: #89b4fa;
  color: #fff;
  transform: translateY(-1px);
}

.sym-btn:active {
  transform: translateY(0) scale(0.95);
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #1e1e2e;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #45475a;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #585b70;
}
</style>