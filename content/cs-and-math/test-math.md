---
title: 数学之美：欧拉公式与薛定谔方程
description: 测试 Nuxt Content 的 Markdown 和 LaTeX 数学公式渲染效果。
date: 2026-07-23
tags: ['数学', '物理', '测试']
---

# 数学之美：欧拉公式与薛定谔方程

你好，欢迎来到小喵博客！这篇文章用于测试 LaTeX 数学公式的渲染效果。🐱

## 1. 行内公式测试

著名的**欧拉公式**被誉为“数学中最美的公式”，它将指数函数与三角函数完美地联系了起来。它的行内公式写法是这样的：$e^{i\pi} + 1 = 0$。

你看，即使在段落中间，$f(x) = \int_{a}^{b} g(x) dx$ 这样的行内公式也能完美融入文本，不会破坏排版。

## 2. 块级公式测试

当我们需要展示复杂的公式时，可以使用双美元符号 `$$` 来创建居中显示的块级公式。

例如，量子力学中著名的**薛定谔方程**：

$$
i\hbar \frac{\partial}{\partial t} \Psi(\mathbf{r},t) = \left[ -\frac{\hbar^2}{2m}\nabla^2 + V(\mathbf{r},t) \right] \Psi(\mathbf{r},t)
$$

再来看一个漂亮的**矩阵乘法**示例：

$$
\begin{pmatrix}
a & b \\
c & d
\end{pmatrix}
\begin{pmatrix}
x \\
y
\end{pmatrix}
=
\begin{pmatrix}
ax + by \\
cx + dy
\end{pmatrix}
$$

## 3. 总结

如果上面的公式显示得非常漂亮（有正确的上下标、积分号和矩阵括号），说明我们的 `remark-math` 和 `rehype-katex` 配置**完全成功**！

> 💡 提示：以后你写的所有技术笔记、数学推导，都可以用这种格式直接写在 Markdown 文件里，Nuxt 会自动帮你渲染成完美的网页。