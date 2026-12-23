
export const colors = {
  background: '#FFFFFF',
  surface: '#F4F4F5',     
  border: '#E4E4E7',
  text: '#18181B',
  textMuted: '#71717A',
  primary: '#18181B',    
  onPrimary: '#FFFFFF',
  danger: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',
};


export const space = (steps: number): number => steps * 8;

export const layout = {
  screenPadding: 16,
  tapTarget: 44,
  radius: 12,
  radiusPill: 999,
};

export const type = {
  title: { fontSize: 24, fontWeight: '700' as const },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  label: { fontSize: 14, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
  tabBarIcon: { fontSize: 12, fontWeight: '400' as const },

  
};