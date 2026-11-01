import { useEffect, useState } from 'react';
import { api } from './api';
import type { Employee } from './types';

const DEPARTMENTS = ['Engineering', 'Design', 'Product', 'Marketing', 'Sales', 'People Ops', 'Finance'];

export function useDepartments() {
  const [departments, setDepartments] = useState<string[]>(DEPARTMENTS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    // derive departments from employee listing pages
    (async () => {
      try {
        const seen = new Set<string>();
        let page = 1;
        // fetch a few pages to gather departments
        for (let i = 0; i < 6; i++) {
          const res = await api.listEmployees({ page, page_size: 100 });
          res.employees.forEach((e) => seen.add(e.department));
          if (res.employees.length < res.page_size) break;
          page++;
        }
        if (!active) return;
        const list = Array.from(seen).sort();
        setDepartments(list.length ? list : DEPARTMENTS);
      } catch {
        /* keep defaults */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { departments, loading };
}

export function useAllEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const all: Employee[] = [];
        let page = 1;
        for (let i = 0; i < 10; i++) {
          const res = await api.listEmployees({ page, page_size: 100 });
          all.push(...res.employees);
          if (res.employees.length < res.page_size) break;
          page++;
        }
        if (!active) return;
        setEmployees(all);
      } catch {
        /* ignore */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { employees, loading };
}
