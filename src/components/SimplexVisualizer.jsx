import React, { useState, useEffect } from 'react';
import { InlineMath } from 'react-katex';
import { motion } from 'framer-motion';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const SimplexVisualizer = () => {
  // Default values matching the example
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

  // Helper to deep copy tableau
  const copyTableau = (t) => JSON.parse(JSON.stringify(t));

  const initializeTableau = () => {
    try {
      const vars = parseInt(numVars);
      const cons = parseInt(numConstraints);
      
      const matrix = [];
      const rowHeaders = [];
      const colHeaders = [];
      
      for (let i = 0; i < vars; i++) colHeaders.push(`x_{${i+1}}`);
      for (let i = 0; i < cons; i++) colHeaders.push(`s_{${i+1}}`);
      colHeaders.push('RHS');

      // Constraint rows
      for (let i = 0; i < cons; i++) {
        const row = [];
        for (let j = 0; j < vars; j++) {
          row.push(parseFloat(constraints[i].coeffs[j]) || 0);
        }
        for (let j = 0; j < cons; j++) {
          row.push(i === j ? 1 : 0);
        }
        row.push(parseFloat(constraints[i].rhs) || 0);
        matrix.push(row);
        rowHeaders.push(`s_{${i+1}}`);
      }

      // Objective row (Z)
      const objRow = [];
      for (let j = 0; j < vars; j++) {
        objRow.push(-(parseFloat(objCoeffs[j]) || 0));
      }
      for (let j = 0; j < cons; j++) objRow.push(0);
      objRow.push(0); // initial Z
      matrix.push(objRow);
      rowHeaders.push('Obj');

      const initialTableau = {
        matrix,
        rowHeaders,
        colHeaders,
        enteringCol: -1,
        leavingRow: -1,
        isOptimal: false,
        isUnbounded: false,
        message: "Bảng đơn hình khởi tạo."
      };

      evaluateStep(initialTableau);
      setTableaus([initialTableau]);
      setCurrentStep(0);
      setError(null);
    } catch (e) {
      setError("Dữ liệu đầu vào không hợp lệ.");
    }
  };

  const evaluateStep = (tableau) => {
    const { matrix, rowHeaders } = tableau;
    const numRows = matrix.length;
    const numCols = matrix[0].length;
    const objRow = matrix[numRows - 1];

    // Check optimal
    let minVal = 0;
    let enteringCol = -1;
    for (let j = 0; j < numCols - 1; j++) {
      if (objRow[j] < minVal - 1e-9) { // tolerance for floating point
        minVal = objRow[j];
        enteringCol = j;
      }
    }

    if (enteringCol === -1) {
      tableau.isOptimal = true;
      tableau.message = "Đã đạt nghiệm tối ưu (Tất cả hệ số hàng mục tiêu >= 0).";
      return;
    }

    tableau.enteringCol = enteringCol;

    // Check leaving row
    let minTheta = Infinity;
    let leavingRow = -1;
    
    for (let i = 0; i < numRows - 1; i++) {
      const val = matrix[i][enteringCol];
      if (val > 1e-9) {
        const rhs = matrix[i][numCols - 1];
        const theta = rhs / val;
        if (theta < minTheta) {
          minTheta = theta;
          leavingRow = i;
        }
      }
    }

    if (leavingRow === -1) {
      tableau.isUnbounded = true;
      tableau.message = "Bài toán không bị chặn (Không có phần tử pivot > 0).";
      return;
    }

    tableau.leavingRow = leavingRow;
    tableau.message = `Chọn cột ${tableau.colHeaders[enteringCol]} làm biến vào, hàng ${rowHeaders[leavingRow]} làm biến ra.`;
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
          // avoid floating point messy like -0.0000000000000004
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
  };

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
        <h2>Nhập Bài Toán (Dạng Chuẩn Hóa Tối Đa)</h2>
        {error && <p style={{ color: 'var(--danger-color)' }}>{error}</p>}
        
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <label style={{ margin: 0 }}>Hàm mục tiêu: Max Z = </label>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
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
          <label>Các Ràng buộc (<InlineMath math="\le" />)</label>
          {constraints.map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '0.75rem' }}>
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

        <button className="btn" onClick={initializeTableau}>Khởi tạo Bảng</button>
      </div>

      {currentT && (
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Bảng Đơn hình - Bước {currentStep}</h2>
            <div className="controls" style={{ marginTop: 0 }}>
              <button 
                className="btn btn-secondary" 
                disabled={currentStep === 0} 
                onClick={() => setCurrentStep(prev => prev - 1)}
              >
                Trước
              </button>
              <button 
                className="btn" 
                disabled={currentT.isOptimal || currentT.isUnbounded || currentStep < tableaus.length - 1} 
                onClick={doNextStep}
              >
                Tiếp tục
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
            <p><strong>Trạng thái: </strong> {currentT.message}</p>
          </div>

          <div className="simplex-table-wrapper">
            <table className="simplex-table">
              <thead>
                <tr>
                  <th>Cơ sở</th>
                  {currentT.colHeaders.map((col, i) => (
                    <th key={i}><InlineMath math={col} /></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentT.matrix.map((row, i) => {
                  const isObjRow = i === currentT.matrix.length - 1;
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
