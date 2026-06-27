import React, { useState, useEffect, useRef } from 'react';
import { InlineMath } from 'react-katex';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Plus, Minus } from 'lucide-react';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const SimplexVisualizer = () => {
  const [numVars, setNumVars] = useState(2);
  const [numConstraints, setNumConstraints] = useState(2);
  
  const [objCoeffs, setObjCoeffs] = useState([3, 5]);
  const [constraints, setConstraints] = useState([
    { coeffs: [1, 1], rhs: 4 },
    { coeffs: [1, 3], rhs: 6 }
  ]);

  const [tableaus, setTableaus] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState(null);
  
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Update arrays when dimensions change
  const changeNumVars = (delta) => {
    const newVal = numVars + delta;
    if (newVal < 2 || newVal > 6) return;
    setNumVars(newVal);
    
    setObjCoeffs(prev => {
      const arr = [...prev];
      if (delta > 0) arr.push(0);
      else arr.pop();
      return arr;
    });

    setConstraints(prev => prev.map(c => {
      const coeffs = [...c.coeffs];
      if (delta > 0) coeffs.push(0);
      else coeffs.pop();
      return { ...c, coeffs };
    }));
  };

  const changeNumConstraints = (delta) => {
    const newVal = numConstraints + delta;
    if (newVal < 1 || newVal > 6) return;
    setNumConstraints(newVal);
    
    setConstraints(prev => {
      const arr = [...prev];
      if (delta > 0) {
        arr.push({ coeffs: Array(numVars).fill(0), rhs: 0 });
      } else {
        arr.pop();
      }
      return arr;
    });
  };

  const speak = (text) => {
    if (!soundEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel(); // Stop current speech
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Try to find a Vietnamese voice
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find(v => v.lang.includes('vi'));
    if (viVoice) {
      utterance.voice = viVoice;
    } else {
      utterance.lang = 'vi-VN';
    }
    
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const copyTableau = (t) => JSON.parse(JSON.stringify(t));

  const initializeTableau = () => {
    try {
      const matrix = [];
      const rowHeaders = [];
      const colHeaders = [];
      
      for (let i = 0; i < numVars; i++) colHeaders.push(`x_{${i+1}}`);
      for (let i = 0; i < numConstraints; i++) colHeaders.push(`s_{${i+1}}`);
      colHeaders.push('RHS');

      // Constraint rows
      for (let i = 0; i < numConstraints; i++) {
        const row = [];
        for (let j = 0; j < numVars; j++) {
          row.push(parseFloat(constraints[i].coeffs[j]) || 0);
        }
        for (let j = 0; j < numConstraints; j++) {
          row.push(i === j ? 1 : 0);
        }
        row.push(parseFloat(constraints[i].rhs) || 0);
        matrix.push(row);
        rowHeaders.push(`s_{${i+1}}`);
      }

      // Objective row (Z)
      const objRow = [];
      for (let j = 0; j < numVars; j++) {
        objRow.push(-(parseFloat(objCoeffs[j]) || 0));
      }
      for (let j = 0; j < numConstraints; j++) objRow.push(0);
      objRow.push(0); // initial Z
      matrix.push(objRow);
      rowHeaders.push('Obj');

      const initialTableau = {
        matrix,
        rowHeaders,
        colHeaders,
        enteringCol: -1,
        leavingRow: -1,
        thetas: Array(numConstraints).fill(null), // Ratio array
        isOptimal: false,
        isUnbounded: false,
        message: "Bảng đơn hình khởi tạo. Hãy kiểm tra điều kiện tối ưu ở hàng mục tiêu."
      };

      evaluateStep(initialTableau);
      setTableaus([initialTableau]);
      setCurrentStep(0);
      setError(null);
      speak(initialTableau.message);
    } catch (e) {
      setError("Dữ liệu đầu vào không hợp lệ.");
    }
  };

  const evaluateStep = (tableau) => {
    const { matrix, rowHeaders, colHeaders } = tableau;
    const numRows = matrix.length;
    const numCols = matrix[0].length;
    const objRow = matrix[numRows - 1];

    // Reset thetas
    tableau.thetas = Array(numRows - 1).fill(null);

    // Check optimal
    let minVal = 0;
    let enteringCol = -1;
    for (let j = 0; j < numCols - 1; j++) {
      if (objRow[j] < minVal - 1e-9) { 
        minVal = objRow[j];
        enteringCol = j;
      }
    }

    if (enteringCol === -1) {
      tableau.isOptimal = true;
      tableau.message = "Tuyệt vời, đã đạt nghiệm tối ưu vì tất cả hệ số hàng mục tiêu đều lớn hơn hoặc bằng không.";
      return;
    }

    tableau.enteringCol = enteringCol;

    // Check leaving row and calculate thetas
    let minTheta = Infinity;
    let leavingRow = -1;
    
    for (let i = 0; i < numRows - 1; i++) {
      const val = matrix[i][enteringCol];
      if (val > 1e-9) {
        const rhs = matrix[i][numCols - 1];
        const theta = rhs / val;
        tableau.thetas[i] = { rhs, val, theta }; // For rendering
        
        if (theta < minTheta) {
          minTheta = theta;
          leavingRow = i;
        }
      }
    }

    if (leavingRow === -1) {
      tableau.isUnbounded = true;
      tableau.message = "Bài toán không bị chặn vì không có phần tử dương nào trong cột biến vào.";
      return;
    }

    tableau.leavingRow = leavingRow;
    
    // Clean string for speech (remove latex syntax for readable text)
    const entName = colHeaders[enteringCol].replace(/[{}_]/g, '');
    const leavName = rowHeaders[leavingRow].replace(/[{}_]/g, '');
    tableau.message = `Chọn cột ${entName} làm biến vào vì có giá trị âm nhất. Tính các tỉ lệ và chọn hàng ${leavName} làm biến ra vì có tỉ lệ dương nhỏ nhất.`;
  };

  const doNextStep = () => {
    if (tableaus.length === 0 || currentStep >= tableaus.length) return;
    const currentTab = tableaus[currentStep];
    if (currentTab.isOptimal || currentTab.isUnbounded) return;

    const nextTab = copyTableau(currentTab);
    const { matrix, rowHeaders, colHeaders, enteringCol, leavingRow } = nextTab;
    const numRows = matrix.length;
    const numCols = matrix[0].length;

    // Pivot element
    const pivot = matrix[leavingRow][enteringCol];

    // Update row header
    rowHeaders[leavingRow] = colHeaders[enteringCol];

    // Divide leaving row by pivot
    for (let j = 0; j < numCols; j++) {
      matrix[leavingRow][j] /= pivot;
    }

    // Eliminate other rows
    for (let i = 0; i < numRows; i++) {
      if (i !== leavingRow) {
        const factor = matrix[i][enteringCol];
        for (let j = 0; j < numCols; j++) {
          matrix[i][j] -= factor * matrix[leavingRow][j];
          if (Math.abs(matrix[i][j]) < 1e-10) matrix[i][j] = 0;
        }
      }
    }

    // Reset pivot selections
    nextTab.enteringCol = -1;
    nextTab.leavingRow = -1;
    
    evaluateStep(nextTab);
    
    setTableaus([...tableaus.slice(0, currentStep + 1), nextTab]);
    setCurrentStep(currentStep + 1);
    speak(nextTab.message);
  };

  const solveAll = () => {
    let tab = tableaus[currentStep];
    const newTabs = [...tableaus.slice(0, currentStep + 1)];
    let failsafe = 0;
    
    while (!tab.isOptimal && !tab.isUnbounded && failsafe < 20) {
      const nextTab = copyTableau(tab);
      const { matrix, rowHeaders, colHeaders, enteringCol, leavingRow } = nextTab;
      const numRows = matrix.length;
      const numCols = matrix[0].length;
      const pivot = matrix[leavingRow][enteringCol];
      rowHeaders[leavingRow] = colHeaders[enteringCol];
      for (let j = 0; j < numCols; j++) matrix[leavingRow][j] /= pivot;
      for (let i = 0; i < numRows; i++) {
        if (i !== leavingRow) {
          const factor = matrix[i][enteringCol];
          for (let j = 0; j < numCols; j++) {
            matrix[i][j] -= factor * matrix[leavingRow][j];
            if (Math.abs(matrix[i][j]) < 1e-10) matrix[i][j] = 0;
          }
        }
      }
      nextTab.enteringCol = -1;
      nextTab.leavingRow = -1;
      evaluateStep(nextTab);
      newTabs.push(nextTab);
      tab = nextTab;
      failsafe++;
    }
    setTableaus(newTabs);
    setCurrentStep(newTabs.length - 1);
    speak(tab.message);
  };

  const jumpToStep = (step) => {
    setCurrentStep(step);
    speak(tableaus[step].message);
  }

  // Run on mount
  useEffect(() => {
    initializeTableau();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleObjChange = (idx, val) => {
    const newObj = [...objCoeffs];
    newObj[idx] = val;
    setObjCoeffs(newObj);
  };

  const handleConstChange = (cIdx, vIdx, val) => {
    const newConsts = [...constraints];
    newConsts[cIdx].coeffs[vIdx] = val;
    setConstraints(newConsts);
  };

  const handleConstRhsChange = (cIdx, val) => {
    const newConsts = [...constraints];
    newConsts[cIdx].rhs = val;
    setConstraints(newConsts);
  };

  const currentT = tableaus[currentStep];

  const formatNumber = (num) => {
    if (Number.isInteger(num)) return num;
    return parseFloat(num.toFixed(3));
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={cardVariants}>
      <div className="glass-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>Nhập Bài Toán (Dạng Chuẩn Hóa Tối Đa)</h2>
          
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Số biến:</span>
              <button className="btn btn-secondary" style={{ padding: '0.25rem', display: 'flex' }} onClick={() => changeNumVars(-1)}><Minus size={16} /></button>
              <span style={{ width: '20px', textAlign: 'center', fontWeight: 'bold' }}>{numVars}</span>
              <button className="btn btn-secondary" style={{ padding: '0.25rem', display: 'flex' }} onClick={() => changeNumVars(1)}><Plus size={16} /></button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.25rem 0.5rem', borderRadius: '0.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Số ràng buộc:</span>
              <button className="btn btn-secondary" style={{ padding: '0.25rem', display: 'flex' }} onClick={() => changeNumConstraints(-1)}><Minus size={16} /></button>
              <span style={{ width: '20px', textAlign: 'center', fontWeight: 'bold' }}>{numConstraints}</span>
              <button className="btn btn-secondary" style={{ padding: '0.25rem', display: 'flex' }} onClick={() => changeNumConstraints(1)}><Plus size={16} /></button>
            </div>
          </div>
        </div>

        {error && <p style={{ color: 'var(--danger-color)' }}>{error}</p>}
        
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <label style={{ margin: 0 }}>Hàm mục tiêu: Max Z = </label>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {objCoeffs.map((c, i) => (
              <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="number" 
                  className="input-field" 
                  style={{ width: '80px', padding: '0.5rem' }}
                  value={c}
                  onChange={(e) => handleObjChange(i, e.target.value)}
                />
                <InlineMath math={`x_{${i+1}}`} />
                {i < objCoeffs.length - 1 && ' + '}
              </span>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>Các Ràng buộc (<InlineMath math={"\\le"} />)</label>
          {constraints.map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              {c.coeffs.map((coeff, j) => (
                <span key={j} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input 
                    type="number" 
                    className="input-field" 
                    style={{ width: '80px', padding: '0.5rem' }}
                    value={coeff}
                    onChange={(e) => handleConstChange(i, j, e.target.value)}
                  />
                  <InlineMath math={`x_{${j+1}}`} />
                  {j < c.coeffs.length - 1 && ' + '}
                </span>
              ))}
              <span> &le; </span>
              <input 
                type="number" 
                className="input-field" 
                style={{ width: '100px', padding: '0.5rem' }}
                value={c.rhs}
                onChange={(e) => handleConstRhsChange(i, e.target.value)}
              />
            </div>
          ))}
        </div>

        <button className="btn" onClick={initializeTableau}>Khởi tạo Bảng & Bắt đầu giải</button>
      </div>

      {currentT && (
        <div className="glass-card" style={{ paddingBottom: '3rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <h2 style={{ margin: 0 }}>Bảng Đơn hình - Bước {currentStep}</h2>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '0.5rem', display: 'flex', borderRadius: '50%' }}
                onClick={() => {
                  setSoundEnabled(!soundEnabled);
                  if (soundEnabled) window.speechSynthesis.cancel();
                  else speak(currentT.message);
                }}
                title={soundEnabled ? "Tắt âm thanh hướng dẫn" : "Bật âm thanh hướng dẫn"}
              >
                {soundEnabled ? <Volume2 size={20} className="text-accent-color" /> : <VolumeX size={20} />}
              </button>
            </div>

            <div className="controls" style={{ marginTop: 0 }}>
              <button 
                className="btn btn-secondary" 
                disabled={currentStep === 0} 
                onClick={() => jumpToStep(currentStep - 1)}
              >
                Trở lại
              </button>
              <button 
                className="btn" 
                disabled={currentT.isOptimal || currentT.isUnbounded || currentStep < tableaus.length - 1} 
                onClick={doNextStep}
              >
                Bước Tiếp theo
              </button>
              <button 
                className="btn btn-secondary" 
                disabled={currentT.isOptimal || currentT.isUnbounded} 
                onClick={solveAll}
              >
                Giải nhanh
              </button>
            </div>
          </div>

          <div className="highlight-box">
            <p style={{ margin: 0 }}><strong>💡 Trạng thái: </strong> {currentT.message}</p>
          </div>

          <div className="simplex-table-wrapper">
            <table className="simplex-table">
              <thead>
                <tr>
                  <th>Cơ sở</th>
                  {currentT.colHeaders.map((col, i) => (
                    <th key={i}><InlineMath math={col} /></th>
                  ))}
                  <th style={{ backgroundColor: 'rgba(56, 189, 248, 0.1)', borderLeft: '2px solid rgba(255,255,255,0.2)' }}>
                    <InlineMath math={"\\theta"} /> (Tỉ lệ)
                  </th>
                </tr>
              </thead>
              <tbody>
                {currentT.matrix.map((row, i) => {
                  const isObjRow = i === currentT.matrix.length - 1;
                  const thetaInfo = isObjRow ? null : currentT.thetas[i];
                  
                  return (
                    <tr 
                      key={i} 
                      className={`${isObjRow ? 'obj-row' : ''} ${i === currentT.leavingRow ? 'leaving-row' : ''}`}
                    >
                      <td><strong>{isObjRow ? 'Obj' : <InlineMath math={currentT.rowHeaders[i]} />}</strong></td>
                      {row.map((val, j) => {
                        const isPivotCol = j === currentT.enteringCol;
                        const isPivot = isPivotCol && i === currentT.leavingRow;
                        const isOptimalVal = isObjRow && j === row.length - 1 && currentT.isOptimal;
                        
                        let cellClass = "";
                        if (isPivot) cellClass = "pivot-cell";
                        else if (isPivotCol) cellClass = "entering-col";
                        else if (isOptimalVal) cellClass = "optimal-val";

                        return (
                          <td key={j} className={cellClass}>
                            {formatNumber(val)}
                          </td>
                        );
                      })}
                      {/* Ratio Column */}
                      <td style={{ 
                        borderLeft: '2px solid rgba(255,255,255,0.2)', 
                        color: 'var(--text-secondary)',
                        fontFamily: 'monospace' 
                      }}>
                        {isObjRow ? '-' : (
                          thetaInfo ? `${formatNumber(thetaInfo.rhs)} / ${formatNumber(thetaInfo.val)} = ${formatNumber(thetaInfo.theta)}` : '-'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export default SimplexVisualizer;
