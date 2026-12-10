%% hwstyle.cls
%% Клас для домашніх завдань. Стилістика адаптована з ucuproposal.cls
%% (акцентний колір УКУ, Charis SIL). Компілювати XeLaTeX.
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{hwstyle}[2026/09/21 v1.0 homework class]
\LoadClass[11pt,a4paper]{article}

\RequirePackage{fontspec}
\RequirePackage{polyglossia}
\setmainlanguage{ukrainian}
\setotherlanguage{english}

\RequirePackage{amsmath,amssymb}
\RequirePackage{unicode-math}
\RequirePackage{graphicx}
\RequirePackage{float}
\RequirePackage{fvextra}
\RequirePackage{xcolor}
\RequirePackage{titlesec}
\RequirePackage{enumitem}
\RequirePackage{array}
\RequirePackage[a4paper,left=22mm,right=22mm,top=25mm,bottom=25mm]{geometry}

%% ------------------------------------------------------------------
%% Кольори
%% ------------------------------------------------------------------
\definecolor{accent}{HTML}{B4561A} % dark shade of the project orange E07A2E
\definecolor{ucutext}{HTML}{2B2B2B}
\definecolor{ucugray}{HTML}{8A8A8A}
\AtBeginDocument{\color{ucutext}}

%% ------------------------------------------------------------------
%% Шрифти. Charis SIL вантажиться за іменем файлу (швидко); резервні
%% шрифти лишаються, щоб компіляція не падала.
%% Математика: цифри та латинські літери (прямі й курсивні) беруться з
%% основного шрифту, тож формули, у т.ч. у таблицях, не виділяються
%% з тексту; решта символів — Latin Modern Math.
%% ------------------------------------------------------------------
\IfFontExistsTF{CharisSIL-Regular.ttf}{%
  \setmainfont{CharisSIL}[Extension=.ttf,UprightFont=*-Regular,BoldFont=*-Bold,
    ItalicFont=*-Italic,BoldItalicFont=*-BoldItalic]%
  \setmathfont{Latin Modern Math}%
  \setmathfont[range={up/{num,latin,Latin}}]{CharisSIL-Regular.ttf}%
  \setmathfont[range={it/{latin,Latin}}]{CharisSIL-Italic.ttf}%
  \setmathfont[range={bfup/{num,latin,Latin}}]{CharisSIL-Bold.ttf}%
}{%
  \IfFontExistsTF{Liberation Serif}{%
    \setmainfont{Liberation Serif}%
    \setmathfont{Latin Modern Math}%
    \setmathfont[range={up/{num,latin,Latin}}]{Liberation Serif}%
    \setmathfont[range={it/{latin,Latin}}]{Liberation Serif Italic}%
  }{%
    \setmainfont{DejaVu Serif}%
    \setmathfont{Latin Modern Math}%
  }%
}

\IfFontExistsTF{FiraMono-Regular.otf}{%
  \setmonofont{FiraMono}[Extension=.otf,UprightFont=*-Regular,BoldFont=*-Bold,Scale=MatchLowercase]%
}{%
  \IfFontExistsTF{Liberation Mono}{\setmonofont{Liberation Mono}[Scale=MatchLowercase]}
    {\setmonofont{DejaVu Sans Mono}[Scale=MatchLowercase]}%
}

\setlength{\parindent}{0pt}
\setlength{\parskip}{0.4em}
\linespread{1.15}

%% ------------------------------------------------------------------
%% Заголовки: шрифт основного тексту (напівжирний), колір accent
%% ------------------------------------------------------------------
\setcounter{secnumdepth}{0}
\titleformat{\section}
  {\normalfont\bfseries\fontsize{13}{16}\selectfont\color{accent}}{}{0pt}{}
\titlespacing*{\section}{0pt}{1.1em}{0.5em}
\titleformat{\subsection}
  {\normalfont\bfseries\fontsize{11}{14}\selectfont\color{accent}}{}{0pt}{}
\titlespacing*{\subsection}{0pt}{0.9em}{0.4em}
\titleformat{\paragraph}[runin]
  {\normalfont\bfseries\color{accent}}{}{0pt}{}[.\ ]
\titlespacing*{\paragraph}{0pt}{0.8em}{0.6em}

\setlist[itemize]{nosep,leftmargin=1.2em,label={\color{accent}\rule{0.8ex}{0.8ex}}}
\setlist[enumerate]{nosep,leftmargin=1.4em}

%% ------------------------------------------------------------------
%% Сторінка: без колонтитулів, лише номер сторінки внизу по центру
%% ------------------------------------------------------------------
\pagestyle{plain}

%% ------------------------------------------------------------------
%% Титульний блок
%% ------------------------------------------------------------------
\makeatletter
%% \subtitle{...} — підзаголовок під головною назвою (необов'язковий)
\newcommand{\subtitle}[1]{\def\@subtitle{#1}}
\let\@subtitle\@empty
\renewcommand{\maketitle}{%
  \begingroup
  \setlength{\parskip}{0pt}\raggedright
  {\bfseries\fontsize{20}{24}\selectfont\color{accent}\@title}\par
  \ifx\@subtitle\@empty\else
    \vspace{1.5mm}
    {\fontsize{13}{16}\selectfont\color{ucutext}\@subtitle}\par
  \fi
  \vspace{3mm}
  {\color{accent}\rule{\linewidth}{0.6pt}}\par
  \vspace{2mm}
  {\itshape\color{ucugray}\@author}\par
  \vspace{4mm}
  \endgroup
}
\makeatother

%% ------------------------------------------------------------------
%% Інше
%% ------------------------------------------------------------------
\RequirePackage[colorlinks=true,allcolors=accent,bookmarks=false,pdfpagelabels=false]{hyperref}
\graphicspath{{figures/}}
\setlength{\abovecaptionskip}{4pt}
\fvset{fontsize=\footnotesize, numbers=left, numbersep=6pt, breaklines=true, frame=single}
\renewcommand{\arraystretch}{1.3}

\newcommand{\R}{\mathbb{R}}
\newcommand{\dd}{\,\mathrm{d}}
\newcommand{\Task}[2]{\section*{Завдання #1}\textit{#2}\par\medskip}
\newcommand{\Ans}[1]{\par\smallskip\noindent{\bfseries\color{accent}Відповідь.}\ #1\par}

\endinput
