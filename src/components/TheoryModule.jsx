import React from 'react';
import { BlockMath, InlineMath } from 'react-katex';
import { motion } from 'framer-motion';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const TheoryModule = () => {
  return (
    <motion.div 
      className="theory-content"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div className="glass-card" variants={cardVariants}>
        <h2>Quy hoạch Tuyến tính: Nhắc lại</h2>
        
        <div className="highlight-box">
          <h3>Bài toán QHTT tổng quát</h3>
          <p><strong>Tối đa hóa (hoặc tối thiểu hóa)</strong> <InlineMath math={"c_1x_1 + \\dots + c_nx_n"} /></p>
          <p><strong>Ràng buộc:</strong> <InlineMath math={"a_{i1}x_1 + \\dots + a_{in}x_n \\le"} /> (hoặc <InlineMath math={"\\ge, ="} />) <InlineMath math={"b_i"} />, với <InlineMath math={"i=1,\\dots,m"} /></p>
          <p><strong>Điều kiện không âm:</strong> <InlineMath math={"x_1 \\ge 0, \\dots, x_n \\ge 0"} /></p>
        </div>

        <p><strong>Ví dụ minh họa:</strong></p>
        <BlockMath math={"\\max (3x + 5y)"} />
        <BlockMath math={"\\text{s.t.} \\quad x+y \\le 4,\\; x+3y \\le 6,\\; x,y \\ge 0"} />

        <div className="highlight-box" style={{ marginTop: '2rem' }}>
          <h3>Định lý Điểm cực trị</h3>
          <p>Bài toán QHTT với vùng khả thi bị chặn, không rỗng luôn có nghiệm tối ưu tại một <strong>đỉnh (điểm cực trị)</strong> của vùng khả thi.</p>
        </div>
      </motion.div>

      <motion.div className="glass-card" variants={cardVariants}>
        <h2>Dạng Chuẩn (Standard Form)</h2>
        <div className="highlight-box">
          <h3>Yêu cầu của dạng chuẩn</h3>
          <ul>
            <li>Bài toán <strong>tối đa hóa</strong>.</li>
            <li>Tất cả ràng buộc (ngoài điều kiện không âm) là <strong>phương trình</strong> với vế phải <InlineMath math={"\\ge 0"} />.</li>
            <li>Tất cả biến phải <strong>không âm</strong>.</li>
          </ul>
        </div>

        <h3>Chuyển về dạng chuẩn:</h3>
        <ol>
          <li><strong>Biến bù (slack variable):</strong> Bất đẳng thức <InlineMath math={"\\le"} /> thêm biến bù <InlineMath math={"u \\ge 0"} />.</li>
          <li><strong>Đảo dấu:</strong> Nếu tối thiểu hóa <InlineMath math={"f \\Rightarrow"} /> tối đa hóa <InlineMath math={"-f"} />.</li>
        </ol>

        <p><strong>Ví dụ:</strong> Bài toán <InlineMath math={"3x+5y"} /> trở thành:</p>
        <BlockMath math={"\\max 3x + 5y + 0u + 0v"} />
        <BlockMath math={"\\text{s.t.} \\quad x+y+u=4, \\; x+3y+v=6, \\; x,y,u,v \\ge 0"} />

        <div className="highlight-box" style={{ marginTop: '2rem' }}>
          <h3>Nghiệm cơ sở (Basic Solution)</h3>
          <p>Đặt <InlineMath math={"n - m"} /> biến bằng 0 (biến <strong>phi cơ sở</strong>), giải hệ <InlineMath math={"m"} /> phương trình còn lại <InlineMath math={"\\Rightarrow"} /> biến <strong>cơ sở</strong>. Nếu tất cả không âm <InlineMath math={"\\Rightarrow"} /> <strong>nghiệm cơ sở khả thi</strong>, tương ứng 1-1 với một đỉnh của vùng khả thi.</p>
        </div>
      </motion.div>

      <motion.div className="glass-card" variants={cardVariants}>
        <h2>Bảng Đơn hình (Simplex Tableau)</h2>
        <p><strong>Nghiệm cơ sở khả thi ban đầu</strong> <InlineMath math={"(0,0,4,6)"} /> với bảng:</p>
        
        <div className="simplex-table-wrapper">
          <table className="simplex-table">
            <thead>
              <tr>
                <th></th>
                <th><InlineMath math={"x"} /></th>
                <th><InlineMath math={"y"} /></th>
                <th><InlineMath math={"u"} /></th>
                <th><InlineMath math={"v"} /></th>
                <th>RHS</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>u</strong></td>
                <td>1</td>
                <td>1</td>
                <td>1</td>
                <td>0</td>
                <td>4</td>
              </tr>
              <tr>
                <td><strong>v</strong></td>
                <td>1</td>
                <td>3</td>
                <td>0</td>
                <td>1</td>
                <td>6</td>
              </tr>
              <tr className="obj-row">
                <td><strong>Obj</strong></td>
                <td>-3</td>
                <td className="entering-col">-5</td>
                <td>0</td>
                <td>0</td>
                <td>0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ul>
          <li><strong>Hàng mục tiêu (Objective row):</strong> Các hệ số hàm mục tiêu đảo dấu + giá trị hiện tại.</li>
          <li><strong>Kiểm tra tối ưu:</strong> Nếu tất cả phần tử hàng mục tiêu <InlineMath math={"\\ge 0 \\Rightarrow"} /> tối ưu.</li>
          <li><strong>Biến vào (Entering variable):</strong> Chọn cột có giá trị âm nhất trong hàng mục tiêu.</li>
          <li><strong>Tỉ lệ <InlineMath math={"\\theta"} />:</strong> Tính <InlineMath math={"\\theta ="} /> RHS / (Phần tử dương cột pivot), chọn hàng min <InlineMath math={"\\theta \\Rightarrow"} /> <strong>biến ra</strong>.</li>
        </ul>
      </motion.div>

      <motion.div className="glass-card" variants={cardVariants}>
        <h2>Phương pháp Đơn hình: Các bước</h2>
        <div className="highlight-box">
          <ol>
            <li><strong>Bước 0 – Khởi tạo:</strong> Đưa bài toán về dạng chuẩn, lập bảng đơn hình ban đầu.</li>
            <li><strong>Bước 1 – Kiểm tra tối ưu:</strong> Nếu tất cả phần tử hàng mục tiêu <InlineMath math={"\\ge 0 \\Rightarrow"} /> <strong>DỪNG</strong> (tối ưu).</li>
            <li><strong>Bước 2 – Tìm biến vào:</strong> Chọn cột có phần tử âm nhất trong hàng mục tiêu (cột pivot).</li>
            <li><strong>Bước 3 – Tìm biến ra:</strong> Tính tỉ lệ <InlineMath math={"\\theta_i = \\text{RHS}_i /"} /> (phần tử dương cột pivot). Chọn hàng có <InlineMath math={"\\theta"} /> nhỏ nhất (hàng pivot). Nếu không có phần tử dương <InlineMath math={"\\Rightarrow"} /> bài toán <strong>không bị chặn</strong>.</li>
            <li><strong>Bước 4 – Lập bảng mới (Pivoting):</strong>
              <ul>
                <li>Chia hàng pivot cho phần tử pivot.</li>
                <li>Trừ mỗi hàng khác (kể cả hàng mục tiêu) bằng bội hàng pivot mới.</li>
              </ul>
            </li>
            <li>Quay về Bước 1.</li>
          </ol>
        </div>
      </motion.div>

      <motion.div className="glass-card" variants={cardVariants}>
        <h2>Đơn hình: Ví dụ minh họa (tiếp)</h2>
        <p><strong>Bước 1:</strong> Biến vào <InlineMath math={"y"} /> (cột có <InlineMath math={"-5"} />), <InlineMath math={"\\theta_u = 4/1 = 4"} />, <InlineMath math={"\\theta_v = 6/3 = 2 \\Rightarrow"} /> biến ra <InlineMath math={"v"} />.</p>
        <p><strong>Bảng 2</strong> (sau pivoting trên phần tử 3 tại hàng <InlineMath math={"v"} />, cột <InlineMath math={"y"} />):</p>
        
        <div className="simplex-table-wrapper">
          <table className="simplex-table">
            <thead>
              <tr>
                <th></th>
                <th><InlineMath math={"x"} /></th>
                <th><InlineMath math={"y"} /></th>
                <th><InlineMath math={"u"} /></th>
                <th><InlineMath math={"v"} /></th>
                <th>RHS</th>
              </tr>
            </thead>
            <tbody>
              <tr className="leaving-row">
                <td><strong>u</strong></td>
                <td>2/3</td>
                <td>0</td>
                <td>1</td>
                <td>-1/3</td>
                <td>2</td>
              </tr>
              <tr>
                <td><strong>y</strong></td>
                <td>1/3</td>
                <td>1</td>
                <td>0</td>
                <td>1/3</td>
                <td>2</td>
              </tr>
              <tr className="obj-row">
                <td><strong>Obj</strong></td>
                <td className="entering-col">-4/3</td>
                <td>0</td>
                <td>0</td>
                <td>5/3</td>
                <td>10</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p><strong>Bước 2:</strong> Biến vào <InlineMath math={"x"} /> (<InlineMath math={"-4/3"} />), <InlineMath math={"\\theta_u = 2/(2/3) = 3"} />, <InlineMath math={"\\theta_y = 2/(1/3) = 6 \\Rightarrow"} /> biến ra <InlineMath math={"u"} />.</p>
        <p><strong>Bảng 3 (tối ưu):</strong></p>

        <div className="simplex-table-wrapper">
          <table className="simplex-table">
            <thead>
              <tr>
                <th></th>
                <th><InlineMath math={"x"} /></th>
                <th><InlineMath math={"y"} /></th>
                <th><InlineMath math={"u"} /></th>
                <th><InlineMath math={"v"} /></th>
                <th>RHS</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>x</strong></td>
                <td>1</td>
                <td>0</td>
                <td>3/2</td>
                <td>-1/2</td>
                <td>3</td>
              </tr>
              <tr>
                <td><strong>y</strong></td>
                <td>0</td>
                <td>1</td>
                <td>-1/2</td>
                <td>1/2</td>
                <td>1</td>
              </tr>
              <tr className="obj-row">
                <td><strong>Obj</strong></td>
                <td>0</td>
                <td>0</td>
                <td>2</td>
                <td>1</td>
                <td className="optimal-val">14</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p><strong>Nghiệm tối ưu:</strong> <InlineMath math={"x^* = 3"} />, <InlineMath math={"y^* = 1"} />, giá trị hàm mục tiêu <InlineMath math={"= 14"} />.</p>
      </motion.div>
    </motion.div>
  );
};

export default TheoryModule;
