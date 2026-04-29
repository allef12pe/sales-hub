export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      dashboard_campaigns: {
        Row: {
          allowed_ips: Json
          created_at: string | null
          dashboard_fields: Json | null
          data_fim: string
          data_inicio: string
          dias_uteis_corridos: number
          dias_uteis_totais: number
          enabled_tabs: Json
          hora_fim: string
          hora_inicio: string
          id: string
          meta_global: number
          nome: string
          tv_tab_interval: number
          tv_tab_mode: string
          updated_at: string | null
        }
        Insert: {
          allowed_ips?: Json
          created_at?: string | null
          dashboard_fields?: Json | null
          data_fim?: string
          data_inicio?: string
          dias_uteis_corridos?: number
          dias_uteis_totais?: number
          enabled_tabs?: Json
          hora_fim?: string
          hora_inicio?: string
          id?: string
          meta_global?: number
          nome?: string
          tv_tab_interval?: number
          tv_tab_mode?: string
          updated_at?: string | null
        }
        Update: {
          allowed_ips?: Json
          created_at?: string | null
          dashboard_fields?: Json | null
          data_fim?: string
          data_inicio?: string
          dias_uteis_corridos?: number
          dias_uteis_totais?: number
          enabled_tabs?: Json
          hora_fim?: string
          hora_inicio?: string
          id?: string
          meta_global?: number
          nome?: string
          tv_tab_interval?: number
          tv_tab_mode?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      dashboard_funnels: {
        Row: {
          closings: number
          completed_meetings: number
          created_at: string
          funnel_type: string
          id: string
          mql: number
          scheduled_meetings: number
          sql: number
          total_leads: number | null
          updated_at: string
        }
        Insert: {
          closings?: number
          completed_meetings?: number
          created_at?: string
          funnel_type: string
          id?: string
          mql?: number
          scheduled_meetings?: number
          sql?: number
          total_leads?: number | null
          updated_at?: string
        }
        Update: {
          closings?: number
          completed_meetings?: number
          created_at?: string
          funnel_type?: string
          id?: string
          mql?: number
          scheduled_meetings?: number
          sql?: number
          total_leads?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      dashboard_metrics: {
        Row: {
          created_at: string
          fake_sales_enabled: boolean | null
          id: string
          lifetime_initial_slots: number | null
          lifetime_interval_seconds: number | null
          lifetime_interval_seconds_after_first: number | null
          lifetime_max_value: number | null
          lifetime_min_value: number | null
          lifetime_slots: number
          notification_sound_url: string | null
          notification_volume: number
          per_import_initial_slots: number | null
          per_import_interval_seconds: number | null
          per_import_interval_seconds_after_first: number | null
          per_import_max_value: number | null
          per_import_min_value: number | null
          sales: number
          sales_slots: number
          signup_enabled: boolean
          sound_enabled: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          fake_sales_enabled?: boolean | null
          id?: string
          lifetime_initial_slots?: number | null
          lifetime_interval_seconds?: number | null
          lifetime_interval_seconds_after_first?: number | null
          lifetime_max_value?: number | null
          lifetime_min_value?: number | null
          lifetime_slots?: number
          notification_sound_url?: string | null
          notification_volume?: number
          per_import_initial_slots?: number | null
          per_import_interval_seconds?: number | null
          per_import_interval_seconds_after_first?: number | null
          per_import_max_value?: number | null
          per_import_min_value?: number | null
          sales?: number
          sales_slots?: number
          signup_enabled?: boolean
          sound_enabled?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          fake_sales_enabled?: boolean | null
          id?: string
          lifetime_initial_slots?: number | null
          lifetime_interval_seconds?: number | null
          lifetime_interval_seconds_after_first?: number | null
          lifetime_max_value?: number | null
          lifetime_min_value?: number | null
          lifetime_slots?: number
          notification_sound_url?: string | null
          notification_volume?: number
          per_import_initial_slots?: number | null
          per_import_interval_seconds?: number | null
          per_import_interval_seconds_after_first?: number | null
          per_import_max_value?: number | null
          per_import_min_value?: number | null
          sales?: number
          sales_slots?: number
          signup_enabled?: boolean
          sound_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      dashboard_squads: {
        Row: {
          avatar: string
          clients: number
          color: string
          created_at: string
          display_order: number
          id: string
          imports: number
          name: string
          projects: number
          updated_at: string
          workload_percent: number
        }
        Insert: {
          avatar: string
          clients?: number
          color: string
          created_at?: string
          display_order?: number
          id?: string
          imports?: number
          name: string
          projects?: number
          updated_at?: string
          workload_percent?: number
        }
        Update: {
          avatar?: string
          clients?: number
          color?: string
          created_at?: string
          display_order?: number
          id?: string
          imports?: number
          name?: string
          projects?: number
          updated_at?: string
          workload_percent?: number
        }
        Relationships: []
      }
      dashboard_users: {
        Row: {
          analytics_user_id: string | null
          ativo: boolean
          created_at: string | null
          foto_url: string
          id: string
          meta_faturamento_dia: number | null
          meta_individual: number | null
          nome: string
          tipo: string
        }
        Insert: {
          analytics_user_id?: string | null
          ativo?: boolean
          created_at?: string | null
          foto_url?: string
          id?: string
          meta_faturamento_dia?: number | null
          meta_individual?: number | null
          nome: string
          tipo: string
        }
        Update: {
          analytics_user_id?: string | null
          ativo?: boolean
          created_at?: string | null
          foto_url?: string
          id?: string
          meta_faturamento_dia?: number | null
          meta_individual?: number | null
          nome?: string
          tipo?: string
        }
        Relationships: []
      }
      dynamic_ui_layout: {
        Row: {
          ativo: boolean
          code: string
          config: Json
          created_at: string
          data_source_type: string
          entity_type: string
          field_metadata_entity_type: string | null
          field_metadata_source_type: string
          field_metadata_status_id: number | null
          id: string
          label: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          code: string
          config?: Json
          created_at?: string
          data_source_type: string
          entity_type: string
          field_metadata_entity_type?: string | null
          field_metadata_source_type?: string
          field_metadata_status_id?: number | null
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          code?: string
          config?: Json
          created_at?: string
          data_source_type?: string
          entity_type?: string
          field_metadata_entity_type?: string | null
          field_metadata_source_type?: string
          field_metadata_status_id?: number | null
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          is_active: boolean
          name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sales: {
        Row: {
          client_name: string
          created_at: string
          created_by: string | null
          id: string
          squad_name: string | null
          type: string
          value: number
        }
        Insert: {
          client_name: string
          created_at?: string
          created_by?: string | null
          id?: string
          squad_name?: string | null
          type: string
          value: number
        }
        Update: {
          client_name?: string
          created_at?: string
          created_by?: string | null
          id?: string
          squad_name?: string | null
          type?: string
          value?: number
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          created_at: string
          id: string
          read: boolean
          sale_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          read?: boolean
          sale_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          read?: boolean
          sale_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      reuniao_by_lead_indicacao: {
        Row: {
          empresa_indicou: string | null
          id_closer: number | null
          id_sdr: number | null
          indicacao_id: number | null
          indicacao_observacao: string | null
          internal_id_indicou: number | null
          lead_indicou: number | null
          nome_closer: string | null
          nome_indicado: string | null
          nome_indicou: string | null
          nome_sdr: string | null
          numero_indicado: number | null
          nutshell_indicado: number | null
          nutshell_indicou: number | null
          reuniao_id: number | null
          telefone_indicado: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_lead_tag: {
        Args: { p_lead_id: number; p_tag: string }
        Returns: undefined
      }
      auth_check_autenticacao: { Args: never; Returns: undefined }
      auth_check_permissao: {
        Args: { p_permissao: string; p_usuario_id: number }
        Returns: undefined
      }
      auth_get_usuario_id: { Args: never; Returns: number }
      build_dynamic_where: {
        Args: {
          p_entidade_tipo?: string
          p_filters?: Json
          p_segmento_id?: number
        }
        Returns: string
      }
      build_filter_condition: {
        Args: {
          p_dado_tipo: string
          p_operador: string
          p_sql_expr: string
          p_valor: string
        }
        Returns: string
      }
      cancel_sdr_reuniao: { Args: { p_id: number }; Returns: undefined }
      cancel_won: { Args: { p_won_id: number }; Returns: undefined }
      count_leads_by_phone: {
        Args: never
        Returns: {
          leadNumber: number
          telefone: string
        }[]
      }
      delete_closer_won: { Args: { p_id: number }; Returns: undefined }
      delete_lead_status: { Args: { p_id: number }; Returns: undefined }
      delete_reuniao_status: { Args: { p_id: number }; Returns: undefined }
      delete_role: { Args: { p_id: number }; Returns: undefined }
      delete_sdr_reuniao: { Args: { p_id: number }; Returns: undefined }
      delete_segmento: { Args: { p_id: number }; Returns: undefined }
      delete_time: { Args: { p_id: number }; Returns: undefined }
      delete_usuario: { Args: { p_id: number }; Returns: undefined }
      delete_usuario_permissao: { Args: { p_id: number }; Returns: undefined }
      delete_wons_status: { Args: { p_id: number }; Returns: undefined }
      get_all_tags: {
        Args: never
        Returns: {
          tag: string
        }[]
      }
      get_all_usuarios: {
        Args: never
        Returns: {
          ativo: boolean
          email: string
          foto_url: string
          id: number
          nome: string
          role_id: number
          role_nome: string
        }[]
      }
      get_atendimento_contato_by_sdr: {
        Args: {
          end_date: string
          p_sdr_nutshell_ids?: number[]
          start_date: string
        }
        Returns: {
          avg_tempo_horas: number
          contato: number
          date: string
          leads_total: number
          sem_contato: number
        }[]
      }
      get_atendimento_data: {
        Args: {
          end_date: string
          p_sdr_nutshell_ids?: number[]
          start_date: string
        }
        Returns: {
          avg_lead_to_bant_hours: number
          avg_lead_to_ra_hours: number
          avg_lead_to_won_days: number
          bant_com_ra: number
          bant_sem_ra: number
          bant_total: number
          leads_total: number
          noshow_total: number
          ra_total: number
          rr_total: number
          won_total: number
        }[]
      }
      get_atendimento_reunioes_by_sdr: {
        Args: {
          end_date: string
          p_sdr_nutshell_ids?: number[]
          start_date: string
        }
        Returns: {
          date: string
          ra_count: number
          rr_count: number
          won_count: number
        }[]
      }
      get_closer_wons: {
        Args: { closer_ids: number[]; end_date: string; start_date: string }
        Returns: {
          closer_id: number
          created_at: string
          data_won: string
          valor: number
        }[]
      }
      get_closer_wons_detail: {
        Args: { p_closer_id: number }
        Returns: {
          closer_id: number
          created_at: string
          data_won: string
          id: number
          lead_id: string
          lead_number: number
          sdr_id: number
          valor: number
        }[]
      }
      get_custos_by_date: {
        Args: { end_date: string; start_date: string }
        Returns: {
          date: string
          leads_count: number
          noshow_count: number
          won_count: number
        }[]
      }
      get_custos_data: {
        Args: { end_date: string; start_date: string }
        Returns: {
          descarte_count: number
          faturamento_black: number
          faturamento_liquido: number
          faturamento_total: number
          faturamento_xp: number
          leads_total: number
          meta_global: number
          mql1_count: number
          mql2_count: number
          mql3_count: number
          noshow_total: number
          ra_total: number
          rr_total: number
          ticket_count_black: number
          ticket_count_total: number
          ticket_count_xp: number
          ticket_fat_black: number
          ticket_fat_total: number
          ticket_fat_xp: number
          won_count: number
          won_count_black: number
          won_count_xp: number
        }[]
      }
      get_default_permissions_by_entity: {
        Args: { p_entity_id: number; p_entity_type: string }
        Returns: {
          escopo: string
          permissao: string
        }[]
      }
      get_dynamic_ui_layout: {
        Args: { p_code?: string; p_id?: string }
        Returns: Json
      }
      get_entidade_atributos: {
        Args: { p_entidade_tipo: string }
        Returns: Json
      }
      get_entity_form_fields: {
        Args: { p_entidade_tipo: string }
        Returns: Json
      }
      get_etapa_dados: {
        Args: {
          p_entidade_tipo: string
          p_entity_id: number
          p_status_id: number
        }
        Returns: Json
      }
      get_funnel_data: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          leads: number
          mql: number
          ra: number
          rr: number
          sql_count: number
          won: number
        }[]
      }
      get_lead_detail: {
        Args: { p_lead_id: number }
        Returns: {
          assignee_id: number
          assignee_nome: string
          campaign: string
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          email: string
          empresa: string
          etapa_id: number
          etapa_nome: string
          faturamento: string
          id: number
          interesses: Json
          lead_number: number
          nome: string
          nutshell_lead_id: number
          possui100k: boolean
          sdr_id: number
          sdr_nome: string
          source: string
          source_tag: string
          status_id: number
          status_nome: string
          tags: Json
          telefone: string
        }[]
      }
      get_lead_detail_by_number: {
        Args: { p_lead_number: number }
        Returns: {
          assignee_id: number
          assignee_nome: string
          campaign: string
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          email: string
          empresa: string
          etapa_id: number
          etapa_nome: string
          faturamento: string
          id: number
          interesses: Json
          lead_number: number
          nome: string
          nutshell_lead_id: number
          possui100k: boolean
          sdr_id: number
          sdr_nome: string
          source: string
          source_tag: string
          status_id: number
          status_nome: string
          tags: Json
          telefone: string
        }[]
      }
      get_lead_etapas_closer: {
        Args: never
        Returns: {
          id: number
          nome: string
          nutshell_id: number
        }[]
      }
      get_lead_etapas_ordered: {
        Args: never
        Returns: {
          id: number
          nome: string
          ordem: number
        }[]
      }
      get_lead_id_by_number: {
        Args: { p_lead_number: number }
        Returns: {
          id: number
        }[]
      }
      get_lead_statuses: {
        Args: never
        Returns: {
          id: number
          ordem: number
          status: string
        }[]
      }
      get_lead_statuses_ordered: {
        Args: never
        Returns: {
          id: number
          ordem: number
          status: string
        }[]
      }
      get_leads_by_campaign_classified: {
        Args: { end_date: string; start_date: string }
        Returns: {
          campaign: string
          desqualificado: number
          mql1: number
          mql2: number
          mql3: number
          total: number
        }[]
      }
      get_leads_by_date: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          date: string
          descarte: number
          mql1: number
          mql2: number
          mql3: number
          total: number
        }[]
      }
      get_leads_by_faturamento: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          count: number
          faturamento: string
        }[]
      }
      get_leads_by_hour: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          count: number
          hour: number
        }[]
      }
      get_leads_distinct_campaigns: {
        Args: never
        Returns: {
          campaign: string
        }[]
      }
      get_leads_distinct_sources: {
        Args: never
        Returns: {
          source_id: string
          source_name: string
        }[]
      }
      get_leads_faturamento_by_date: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          date: string
          f_1_5m: number
          f_100_250k: number
          f_25_50m: number
          f_250_500k: number
          f_30_50k: number
          f_5_25m: number
          f_50_100k: number
          f_500k_1m: number
          f_50m_mais: number
          menos_30k: number
          nao_tem: number
          sem_info: number
        }[]
      }
      get_leads_kanban: {
        Args: {
          p_filters?: Json
          p_is_null_status?: boolean
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          campaign: string
          created_at: string
          email: string
          empresa: string
          faturamento: string
          id: number
          lead_number: number
          nome: string
          nutshell_lead_id: number
          possui100k: boolean
          sdr_id: number
          sdr_name: string
          source: string
          status_id: number
          step_submitted: number
          telefone: string
          total_count: number
        }[]
      }
      get_leads_list: {
        Args: {
          p_campaign?: string
          p_end_date: string
          p_start_date: string
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          campaign: string
          closer_id: number
          created_at: string
          email: string
          empresa: string
          faturamento: string
          id: number
          lead_number: number
          nome: string
          nutshell_lead_id: number
          possui100k: boolean
          sdr_id: number
          sdr_name: string
          source: string
          status_id: number
          step_submitted: number
          telefone: string
        }[]
      }
      get_leads_paginated: {
        Args: {
          p_filters?: Json
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_sort_dir?: string
          p_sort_field?: string
          p_usuario_id: number
        }
        Returns: {
          campaign: string
          closer_id: number
          created_at: string
          email: string
          empresa: string
          faturamento: string
          id: number
          lead_number: number
          nome: string
          nutshell_lead_id: number
          possui100k: boolean
          sdr_id: number
          sdr_name: string
          source: string
          source_name: string
          status_id: number
          status_name: string
          step_submitted: number
          telefone: string
          total_count: number
        }[]
      }
      get_leads_summary: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          descarte: number
          mql1: number
          mql2: number
          mql3: number
          total: number
        }[]
      }
      get_leads_top_campaigns: {
        Args: {
          end_date: string
          p_campaign?: string
          p_source?: string
          start_date: string
        }
        Returns: {
          campaign: string
          count: number
        }[]
      }
      get_leads_top_sources: {
        Args: { end_date: string; start_date: string }
        Returns: {
          count: number
          source: string
        }[]
      }
      get_lookup_options: {
        Args: { p_atributo_id: number; p_selected_value?: string }
        Returns: Json
      }
      get_lost_outcomes: {
        Args: never
        Returns: {
          id: number
          nome: string
          nutshell_id: number
        }[]
      }
      get_n8n_credentials: {
        Args: never
        Returns: {
          apikey: string
          header: string
        }[]
      }
      get_permissoes_by_type: {
        Args: { p_permissao: string }
        Returns: {
          escopo: string
          id: number
          relacao_tipo: string
          role_id: number
          segmento_id: number
          time_id: number
          usuario_id: number
        }[]
      }
      get_permissoes_catalog: { Args: never; Returns: Json }
      get_produtos_ativos: {
        Args: never
        Returns: {
          id: number
          nome: string
          valor_base: number
        }[]
      }
      get_proxima_etapa: {
        Args: { p_entidade_tipo: string; p_status_id: number }
        Returns: number
      }
      get_referral_history_by_closer: {
        Args: { _closer_id: number }
        Returns: Json
      }
      get_reuniao_statuses: {
        Args: never
        Returns: {
          id: number
          label: string
          ordem: number
        }[]
      }
      get_reunioes_by_lead: {
        Args: { p_lead_id: number }
        Returns: {
          bant: Json
          bant_status: string
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          data_final_agendada: string
          data_inicial_agendada: string
          data_realizada: string
          duracao: number
          id: number
          lead_email: string
          lead_empresa: string
          lead_faturamento: string
          lead_id: number
          lead_nome: string
          lead_number: number
          lead_telefone: string
          link_gravacao: string
          link_reuniao: string
          link_transcricao: string
          observacoes: string
          resultado: string
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_label: string
          tipo_id: number
          tipo_nome: string
          updated_at: string
        }[]
      }
      get_reunioes_kanban: {
        Args: {
          p_filters?: Json
          p_is_null_status?: boolean
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          closer_id: number
          closer_nome: string
          data_inicial_agendada: string
          data_realizada: string
          duracao: number
          id: number
          lead_empresa: string
          lead_id: number
          lead_nome: string
          lead_number: number
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_label: string
          tipo_id: number
          tipo_nome: string
          total_count: number
        }[]
      }
      get_reunioes_list: {
        Args: {
          p_filters?: Json
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          bant: Json
          bant_status: string
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          data_final_agendada: string
          data_inicial_agendada: string
          data_realizada: string
          duracao: number
          id: number
          lead_email: string
          lead_empresa: string
          lead_faturamento: string
          lead_id: number
          lead_nome: string
          lead_number: number
          lead_telefone: string
          link_gravacao: string
          link_reuniao: string
          link_transcricao: string
          observacoes: string
          resultado: string
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_label: string
          tipo_id: number
          tipo_nome: string
          total_count: number
          updated_at: string
        }[]
      }
      get_roles_list: {
        Args: never
        Returns: {
          id: number
          nome: string
        }[]
      }
      get_rr_history_by_closer: { Args: { _closer_id: number }; Returns: Json }
      get_sdr_daily_wons_count: {
        Args: { sdr_ids: number[]; target_date: string }
        Returns: {
          sdr_id: number
          won_count: number
        }[]
      }
      get_sdr_individual_metrics: {
        Args: { end_date: string; p_user_id: number; start_date: string }
        Returns: {
          avg_tempo_agendamento: number
          avg_tempo_contato: number
          avg_tempo_fechamento: number
          bant_total: number
          cargo: string
          data_admissao: string
          leads_total: number
          nome: string
          noshow_count: number
          nutshell_id: number
          photo_url: string
          ra_count: number
          rr_count: number
          won_count: number
        }[]
      }
      get_sdr_reunioes: {
        Args: { end_date: string; sdr_ids: number[]; start_date: string }
        Returns: {
          data_realizada: string
          sdr_id: number
        }[]
      }
      get_sdr_reunioes_detail: {
        Args: { p_sdr_id: number }
        Returns: {
          closer_id: number
          data_agendada: string
          data_realizada: string
          id: number
          lead_id: number
          lead_number: number
          sdr_id: number
        }[]
      }
      get_sdr_weekly_metrics: {
        Args: { p_date_max: string; p_date_min: string; p_sdr_ids: number[] }
        Returns: {
          ra: number
          rr: number
          sdr_id: number
          won: number
        }[]
      }
      get_segmento_detalhes: { Args: { p_id: number }; Returns: Json }
      get_segmentos_list: {
        Args: never
        Returns: {
          ativo: boolean
          descricao: string
          entidade_tipo: string
          id: number
          nome: string
        }[]
      }
      get_signup_enabled: { Args: never; Returns: boolean }
      get_status_formulario: {
        Args: { p_entidade_tipo: string; p_status_id: number }
        Returns: Json
      }
      get_time_membros: {
        Args: never
        Returns: {
          time_id: number
          usuario_id: number
        }[]
      }
      get_times_list: {
        Args: never
        Returns: {
          id: number
          nome: string
          nutshell_id: number
        }[]
      }
      get_user_custom_permissions: {
        Args: { p_usuario_id: number }
        Returns: {
          escopo: string
          permissao: string
          relacao_tipo: string
          role_id: number
          time_id: number
        }[]
      }
      get_user_permissions: {
        Args: { p_usuario_id: number }
        Returns: {
          escopo: string
          permissao: string
          relacao_tipo: string
          role_id: number
          segmento_id: number
          time_id: number
          usuario_alvo_id: number
        }[]
      }
      get_usuario_by_email: {
        Args: { p_email: string }
        Returns: {
          email: string
          id: number
          image_supabase_url: string
          nome: string
          nutshell_id: number
          role_id: number
        }[]
      }
      get_usuarios_by_funcao: {
        Args: { p_funcao: string }
        Returns: {
          email: string
          id: number
          nome: string
          nutshell_id: number
          photo_url: string
        }[]
      }
      get_won_cliente: {
        Args: { p_won_id: number }
        Returns: {
          cargo_empresa: string
          cep: string
          cidade: string
          cnpj: string
          cpf: string
          data_nascimento: string
          email: string
          empresa: string
          endereco: string
          estado: string
          id: number
          lead_id: number
          nome_completo: string
          projeto: string
          sexo: string
          telefone: string
          tem_radar: boolean
        }[]
      }
      get_won_detail: {
        Args: { p_won_id: number }
        Returns: {
          cashback: number
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          data_won: string
          fechou_na_chamada: boolean
          id: number
          lead_empresa: string
          lead_id: number
          lead_nome: string
          lead_number: number
          produto_id: number
          produto_nome: string
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_nome: string
          status_ordem: number
          valor: number
        }[]
      }
      get_won_lead_perfil: {
        Args: { p_won_id: number }
        Returns: {
          bant_authority: string
          bant_budget: string
          bant_need: string
          bant_timing: string
          cargo_empresa: string
          comunicacao: string
          concorrentes: string
          duvidas: string
          expectativas: string
          gatilhos: string
          id: number
          ja_importou: string
          lead_id: number
          motivacao: string
          objecoes: string
          perfil_negocio: string
          personalidade: string
          pesquisou_servicos: string
          pontos_conexao: string
          ramo_atuacao: string
          valor_investimento: string
        }[]
      }
      get_won_pagamentos: {
        Args: { p_won_id: number }
        Returns: {
          created_at: string
          deletado: boolean
          forma_pagamento: string
          id: number
          link_comprovante: string
          link_gerado: string
          pago: boolean
          parcelas: number
          sinal: boolean
          validado: boolean
          validado_motivo: string
          valor: number
          won_id: number
        }[]
      }
      get_wons_kanban: {
        Args: {
          p_filters?: Json
          p_is_null_status?: boolean
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          closer_id: number
          closer_nome: string
          data_won: string
          id: number
          lead_empresa: string
          lead_id: number
          lead_nome: string
          lead_number: number
          produto_nome: string
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_nome: string
          total_count: number
          valor: number
        }[]
      }
      get_wons_list: {
        Args: {
          p_filters?: Json
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_segmento_id?: number
          p_status_id?: number
          p_usuario_id: number
        }
        Returns: {
          cashback: number
          closer_id: number
          closer_nome: string
          created_at: string
          creator_id: number
          creator_nome: string
          data_won: string
          id: number
          lead_empresa: string
          lead_id: number
          lead_nome: string
          lead_number: number
          produto_id: number
          produto_nome: string
          sdr_id: number
          sdr_nome: string
          status_id: number
          status_nome: string
          total_count: number
          valor: number
        }[]
      }
      get_wons_statuses: {
        Args: never
        Returns: {
          id: number
          label: string
          ordem: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_closer_won:
        | { Args: { p_closer_id: number; p_valor: number }; Returns: undefined }
        | {
            Args: {
              p_closer_id: number
              p_created_at: string
              p_lead_id: string
              p_sdr_id: number
              p_valor: number
            }
            Returns: undefined
          }
        | {
            Args: {
              p_closer_id: number
              p_created_at: string
              p_lead_number: number
              p_sdr_id: number
              p_valor: number
            }
            Returns: undefined
          }
      insert_reuniao_agendada: {
        Args: {
          p_closer_id: number
          p_data_inicial: string
          p_lead_id: number
          p_lead_number: number
          p_sdr_id: number
        }
        Returns: number
      }
      insert_sdr_reuniao:
        | { Args: { p_sdr_id: number }; Returns: undefined }
        | {
            Args: {
              p_closer_id: number
              p_data_realizada: string
              p_lead_id: number
              p_sdr_id: number
            }
            Returns: undefined
          }
        | {
            Args: {
              p_closer_id: number
              p_data_realizada: string
              p_lead_number: number
              p_sdr_id: number
            }
            Returns: undefined
          }
      insert_won_novo: {
        Args: {
          p_lead_id: number
          p_lead_number: number
          p_pagamentos: Json
          p_produto_id: number
        }
        Returns: number
      }
      link_auth_user: {
        Args: {
          p_auth_id: string
          p_email: string
          p_nome: string
          p_photo: string
        }
        Returns: {
          email: string
          funcao: string
          id: number
          nome: string
          nutshell_id: number
          photo_url: string
        }[]
      }
      remove_lead_tag: {
        Args: { p_lead_id: number; p_tag: string }
        Returns: undefined
      }
      reorder_lead_statuses: { Args: { p_ids: number[] }; Returns: undefined }
      reorder_reuniao_statuses: {
        Args: { p_ids: number[] }
        Returns: undefined
      }
      reorder_wons_statuses: { Args: { p_ids: number[] }; Returns: undefined }
      save_etapa_dados: {
        Args: { p_dados: Json; p_entidade_tipo: string; p_entity_id: number }
        Returns: undefined
      }
      set_default_permissions: {
        Args: {
          p_entity_id: number
          p_entity_type: string
          p_permissions: Json
        }
        Returns: undefined
      }
      set_time_membros: {
        Args: { p_time_id: number; p_usuario_ids: number[] }
        Returns: undefined
      }
      set_user_permissions: {
        Args: { p_permissions: Json; p_usuario_id: number }
        Returns: undefined
      }
      soft_delete_pagamento: {
        Args: { p_pagamento_id: number }
        Returns: undefined
      }
      update_closer_won:
        | {
            Args: {
              p_created_at: string
              p_id: number
              p_lead_id: string
              p_sdr_id: number
              p_valor: number
            }
            Returns: undefined
          }
        | {
            Args: {
              p_created_at: string
              p_id: number
              p_lead_number: number
              p_sdr_id: number
              p_valor: number
            }
            Returns: undefined
          }
      update_lead_assignee: {
        Args: { p_assignee_id: number; p_lead_id: number }
        Returns: undefined
      }
      update_lead_etapa: {
        Args: { p_etapa_id: number; p_lead_id: number }
        Returns: undefined
      }
      update_lead_status_id: {
        Args: { p_lead_id: number; p_status_id?: number }
        Returns: undefined
      }
      update_sdr_reuniao:
        | {
            Args: {
              p_closer_id: number
              p_data_realizada: string
              p_id: number
              p_lead_id: number
            }
            Returns: undefined
          }
        | {
            Args: {
              p_closer_id: number
              p_data_realizada: string
              p_id: number
              p_lead_number: number
            }
            Returns: undefined
          }
      update_won_field: {
        Args: { p_field: string; p_value: string; p_won_id: number }
        Returns: undefined
      }
      update_won_status: {
        Args: { p_status_id: number; p_won_id: number }
        Returns: undefined
      }
      upsert_lead_status: {
        Args: { p_id?: number; p_ordem?: number; p_status?: string }
        Returns: undefined
      }
      upsert_reuniao_status: {
        Args: { p_id?: number; p_label?: string; p_ordem?: number }
        Returns: undefined
      }
      upsert_role: { Args: { p_id?: number; p_nome?: string }; Returns: number }
      upsert_segmento: {
        Args: {
          p_ativo?: boolean
          p_descricao?: string
          p_entidade_tipo?: string
          p_id?: number
          p_nome?: string
        }
        Returns: undefined
      }
      upsert_segmento_completo: {
        Args: {
          p_ativo?: boolean
          p_descricao?: string
          p_entidade_tipo?: string
          p_grupos?: Json
          p_id?: number
          p_nome?: string
        }
        Returns: number
      }
      upsert_status_formulario: {
        Args: { p_campos: Json; p_entidade_tipo: string; p_status_id: number }
        Returns: undefined
      }
      upsert_time: {
        Args: { p_id?: number; p_nome?: string; p_nutshell_id?: number }
        Returns: number
      }
      upsert_usuario: {
        Args: {
          p_ativo?: boolean
          p_email?: string
          p_id?: number
          p_nome?: string
          p_role_id?: number
        }
        Returns: undefined
      }
      upsert_usuario_permissao: {
        Args: {
          p_escopo?: string
          p_permissao: string
          p_relacao_tipo?: string
          p_role_id?: number
          p_segmento_id?: number
          p_time_id?: number
          p_usuario_alvo_id?: number
          p_usuario_id: number
        }
        Returns: undefined
      }
      upsert_wons_status: {
        Args: { p_id?: number; p_nome?: string; p_ordem?: number }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "editor" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "editor", "user"],
    },
  },
} as const
