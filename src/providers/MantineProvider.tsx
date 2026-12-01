'use client';

import { createTheme, MantineProvider as Provider } from '@mantine/core';
import React from 'react';

const MantineProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = createTheme({
    fontFamily: 'var(--font-baloo), sans-serif',
    headings: {
      fontFamily: 'var(--font-baloo), sans-serif',
    },
  });

  return (
    <Provider withGlobalClasses withCssVariables withStaticClasses theme={theme}>
      {children}
    </Provider>
  );
};

export default MantineProvider;
