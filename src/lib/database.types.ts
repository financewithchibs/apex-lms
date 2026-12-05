
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "announcements": {
                  Row: {
                    "body": string,"course_id": string | null,"created_at": string,"created_by": string | null,"id": string,"published_at": string | null,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"course_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "announcements_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"answer_options": {
                  Row: {
                    "id": string,"is_correct": boolean,"label": string,"position": number,"question_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_correct"?: boolean,"label": string,"position"?: number,"question_id": string
                  }
                  Update: {
                    "id"?: string,"is_correct"?: boolean,"label"?: string,"position"?: number,"question_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "answer_options_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    }
                  ]
                },"assessment_attempts": {
                  Row: {
                    "assessment_id": string,"id": string,"max_marks": number | null,"passed": boolean | null,"score_marks": number | null,"score_percent": number | null,"started_at": string,"status": Database["public"]['Enums']["attempt_status"],"submitted_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"id"?: string,"max_marks"?: number | null,"passed"?: boolean | null,"score_marks"?: number | null,"score_percent"?: number | null,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"submitted_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "assessment_id"?: string,"id"?: string,"max_marks"?: number | null,"passed"?: boolean | null,"score_marks"?: number | null,"score_percent"?: number | null,"started_at"?: string,"status"?: Database["public"]['Enums']["attempt_status"],"submitted_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessment_attempts_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    }
                  ]
                },"assessments": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"instructions": string,"lesson_id": string | null,"max_attempts": number | null,"module_id": string | null,"pass_mark_percent": number,"show_answers_after_submit": boolean,"shuffle_questions": boolean,"status": Database["public"]['Enums']["content_status"],"time_limit_minutes": number | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id"?: string,"instructions"?: string,"lesson_id"?: string | null,"max_attempts"?: number | null,"module_id"?: string | null,"pass_mark_percent"?: number,"show_answers_after_submit"?: boolean,"shuffle_questions"?: boolean,"status"?: Database["public"]['Enums']["content_status"],"time_limit_minutes"?: number | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"instructions"?: string,"lesson_id"?: string | null,"max_attempts"?: number | null,"module_id"?: string | null,"pass_mark_percent"?: number,"show_answers_after_submit"?: boolean,"shuffle_questions"?: boolean,"status"?: Database["public"]['Enums']["content_status"],"time_limit_minutes"?: number | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assessments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessments_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assessments_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"attempt_responses": {
                  Row: {
                    "attempt_id": string,"is_correct": boolean | null,"marks_awarded": number | null,"question_id": string,"selected_option_ids": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "attempt_id": string,"is_correct"?: boolean | null,"marks_awarded"?: number | null,"question_id": string,"selected_option_ids"?: (string)[]
                  }
                  Update: {
                    "attempt_id"?: string,"is_correct"?: boolean | null,"marks_awarded"?: number | null,"question_id"?: string,"selected_option_ids"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "attempt_responses_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "assessment_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attempt_responses_question_id_fkey"
      columns: ["question_id"]
isOneToOne: false
      referencedRelation: "questions"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"bundle_courses": {
                  Row: {
                    "bundle_id": string,"course_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bundle_id": string,"course_id": string
                  }
                  Update: {
                    "bundle_id"?: string,"course_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bundle_courses_bundle_id_fkey"
      columns: ["bundle_id"]
isOneToOne: false
      referencedRelation: "bundles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bundle_courses_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"bundles": {
                  Row: {
                    "created_at": string,"currency": string,"description": string,"id": string,"price_minor": number,"slug": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"price_minor"?: number,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"description"?: string,"id"?: string,"price_minor"?: number,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"checkout_intents": {
                  Row: {
                    "created_at": string,"email_at_checkout": string,"expires_at": string,"id": string,"reference": string,"selar_product_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email_at_checkout": string,"expires_at"?: string,"id"?: string,"reference"?: string,"selar_product_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"email_at_checkout"?: string,"expires_at"?: string,"id"?: string,"reference"?: string,"selar_product_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checkout_intents_selar_product_id_fkey"
      columns: ["selar_product_id"]
isOneToOne: false
      referencedRelation: "selar_products"
      referencedColumns: ["id"]
    }
                  ]
                },"course_prerequisites": {
                  Row: {
                    "course_id": string,"requires_course_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"requires_course_id": string
                  }
                  Update: {
                    "course_id"?: string,"requires_course_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_prerequisites_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "course_prerequisites_requires_course_id_fkey"
      columns: ["requires_course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "access_days": number | null,"created_at": string,"currency": string,"description": string,"duration_minutes": number | null,"id": string,"last_review_on": string | null,"next_review_on": string | null,"outcomes": NonNullable<Json>,"price_minor": number,"published_at": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"subject_id": string,"summary": string,"syllabus_version": string | null,"technical_ref_date": string | null,"thumbnail_path": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_days"?: number | null,"created_at"?: string,"currency"?: string,"description"?: string,"duration_minutes"?: number | null,"id"?: string,"last_review_on"?: string | null,"next_review_on"?: string | null,"outcomes"?: NonNullable<Json>,"price_minor"?: number,"published_at"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"subject_id": string,"summary"?: string,"syllabus_version"?: string | null,"technical_ref_date"?: string | null,"thumbnail_path"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "access_days"?: number | null,"created_at"?: string,"currency"?: string,"description"?: string,"duration_minutes"?: number | null,"id"?: string,"last_review_on"?: string | null,"next_review_on"?: string | null,"outcomes"?: NonNullable<Json>,"price_minor"?: number,"published_at"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"subject_id"?: string,"summary"?: string,"syllabus_version"?: string | null,"technical_ref_date"?: string | null,"thumbnail_path"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_subject_id_fkey"
      columns: ["subject_id"]
isOneToOne: false
      referencedRelation: "subjects"
      referencedColumns: ["id"]
    }
                  ]
                },"enrolments": {
                  Row: {
                    "course_id": string,"created_at": string,"ends_at": string | null,"granted_by": string | null,"id": string,"payment_id": string | null,"reason": string | null,"source": Database["public"]['Enums']["enrolment_source"],"starts_at": string,"status": Database["public"]['Enums']["enrolment_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"ends_at"?: string | null,"granted_by"?: string | null,"id"?: string,"payment_id"?: string | null,"reason"?: string | null,"source": Database["public"]['Enums']["enrolment_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["enrolment_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"ends_at"?: string | null,"granted_by"?: string | null,"id"?: string,"payment_id"?: string | null,"reason"?: string | null,"source"?: Database["public"]['Enums']["enrolment_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["enrolment_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enrolments_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enrolments_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"entitlement_events": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"enrolment_id": string,"event": string,"id": number,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"enrolment_id": string,"event": string,"id"?: never,"reason"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"enrolment_id"?: string,"event"?: string,"id"?: never,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "entitlement_events_enrolment_id_fkey"
      columns: ["enrolment_id"]
isOneToOne: false
      referencedRelation: "enrolments"
      referencedColumns: ["id"]
    }
                  ]
                },"exam_levels": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"name": string,"qualification_id": string,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["content_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name": string,"qualification_id": string,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"qualification_id"?: string,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "exam_levels_qualification_id_fkey"
      columns: ["qualification_id"]
isOneToOne: false
      referencedRelation: "qualifications"
      referencedColumns: ["id"]
    }
                  ]
                },"faqs": {
                  Row: {
                    "answer": string,"created_at": string,"id": string,"position": number,"question": string,"status": Database["public"]['Enums']["content_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"created_at"?: string,"id"?: string,"position"?: number,"question": string,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Update: {
                    "answer"?: string,"created_at"?: string,"id"?: string,"position"?: number,"question"?: string,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lesson_progress": {
                  Row: {
                    "completed_at": string | null,"lesson_id": string,"position_seconds": number,"updated_at": string,"user_id": string,"watched_seconds": number
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"lesson_id": string,"position_seconds"?: number,"updated_at"?: string,"user_id": string,"watched_seconds"?: number
                  }
                  Update: {
                    "completed_at"?: string | null,"lesson_id"?: string,"position_seconds"?: number,"updated_at"?: string,"user_id"?: string,"watched_seconds"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_progress_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_reviews": {
                  Row: {
                    "ai_recommendation": Database["public"]['Enums']["aqm_recommendation"] | null,"corrective_actions": string,"created_at": string,"critical_defects": string,"decided_at": string | null,"decided_by": string | null,"evidence": NonNullable<Json>,"human_decision": Database["public"]['Enums']["aqm_decision"],"id": string,"lesson_id": string,"production_review_passed": boolean,"rejection_conditions": (string)[],"reviewed_on": string,"reviewer_id": string | null,"score_accuracy": number,"score_application": number,"score_audio": number,"score_depth": number,"score_exam": number,"score_instruction": number,"score_syllabus": number,"score_visual": number,"syllabus_version": string | null,"total": number | null,"unverified_matters": string,"updated_at": string,"version_label": string,"aqm_review_passes": boolean | null
                  }
                  ComputedFields: "aqm_review_passes"
                  Insert: {
                    "ai_recommendation"?: Database["public"]['Enums']["aqm_recommendation"] | null,"corrective_actions"?: string,"created_at"?: string,"critical_defects"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"evidence"?: NonNullable<Json>,"human_decision"?: Database["public"]['Enums']["aqm_decision"],"id"?: string,"lesson_id": string,"production_review_passed"?: boolean,"rejection_conditions"?: (string)[],"reviewed_on"?: string,"reviewer_id"?: string | null,"score_accuracy": number,"score_application": number,"score_audio": number,"score_depth": number,"score_exam": number,"score_instruction": number,"score_syllabus": number,"score_visual": number,"syllabus_version"?: string | null,"total"?: never,"unverified_matters"?: string,"updated_at"?: string,"version_label": string
                  }
                  Update: {
                    "ai_recommendation"?: Database["public"]['Enums']["aqm_recommendation"] | null,"corrective_actions"?: string,"created_at"?: string,"critical_defects"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"evidence"?: NonNullable<Json>,"human_decision"?: Database["public"]['Enums']["aqm_decision"],"id"?: string,"lesson_id"?: string,"production_review_passed"?: boolean,"rejection_conditions"?: (string)[],"reviewed_on"?: string,"reviewer_id"?: string | null,"score_accuracy"?: number,"score_application"?: number,"score_audio"?: number,"score_depth"?: number,"score_exam"?: number,"score_instruction"?: number,"score_syllabus"?: number,"score_visual"?: number,"syllabus_version"?: string | null,"total"?: never,"unverified_matters"?: string,"updated_at"?: string,"version_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_reviews_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_videos": {
                  Row: {
                    "created_at": string,"id": string,"is_current": boolean,"lesson_id": string,"version_label": string,"video_asset_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_current"?: boolean,"lesson_id": string,"version_label": string,"video_asset_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_current"?: boolean,"lesson_id"?: string,"version_label"?: string,"video_asset_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_videos_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_videos_video_asset_id_fkey"
      columns: ["video_asset_id"]
isOneToOne: false
      referencedRelation: "video_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "created_at": string,"description": string,"duration_seconds": number | null,"id": string,"is_preview": boolean,"module_id": string,"position": number,"published_at": string | null,"status": Database["public"]['Enums']["content_status"],"syllabus_ref": string | null,"title": string,"updated_at": string,"version_label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"duration_seconds"?: number | null,"id"?: string,"is_preview"?: boolean,"module_id": string,"position": number,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"syllabus_ref"?: string | null,"title": string,"updated_at"?: string,"version_label"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"duration_seconds"?: number | null,"id"?: string,"is_preview"?: boolean,"module_id"?: string,"position"?: number,"published_at"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"syllabus_ref"?: string | null,"title"?: string,"updated_at"?: string,"version_label"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "modules"
      referencedColumns: ["id"]
    }
                  ]
                },"login_events": {
                  Row: {
                    "created_at": string,"event": string,"id": number,"ip_hash": string | null,"user_agent": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event": string,"id"?: never,"ip_hash"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"event"?: string,"id"?: never,"ip_hash"?: string | null,"user_agent"?: string | null,"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"modules": {
                  Row: {
                    "course_id": string,"created_at": string,"description": string,"id": string,"position": number,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"description"?: string,"id"?: string,"position": number,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"position"?: number,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "modules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "external_event_id": string,"id": string,"payload": NonNullable<Json>,"processed_at": string | null,"received_at": string,"rejection_reason": string | null,"source": string,"status": Database["public"]['Enums']["payment_event_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "external_event_id": string,"id"?: string,"payload": NonNullable<Json>,"processed_at"?: string | null,"received_at"?: string,"rejection_reason"?: string | null,"source": string,"status"?: Database["public"]['Enums']["payment_event_status"]
                  }
                  Update: {
                    "external_event_id"?: string,"id"?: string,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"received_at"?: string,"rejection_reason"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["payment_event_status"]
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount_minor": number,"buyer_email": string,"created_at": string,"currency": string,"id": string,"match_status": Database["public"]['Enums']["payment_match"],"paid_at": string | null,"payment_event_id": string | null,"selar_product_id": string | null,"selar_transaction_ref": string,"status": Database["public"]['Enums']["payment_status"],"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"buyer_email": string,"created_at"?: string,"currency": string,"id"?: string,"match_status"?: Database["public"]['Enums']["payment_match"],"paid_at"?: string | null,"payment_event_id"?: string | null,"selar_product_id"?: string | null,"selar_transaction_ref": string,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_minor"?: number,"buyer_email"?: string,"created_at"?: string,"currency"?: string,"id"?: string,"match_status"?: Database["public"]['Enums']["payment_match"],"paid_at"?: string | null,"payment_event_id"?: string | null,"selar_product_id"?: string | null,"selar_transaction_ref"?: string,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_payment_event_id_fkey"
      columns: ["payment_event_id"]
isOneToOne: false
      referencedRelation: "payment_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_selar_product_id_fkey"
      columns: ["selar_product_id"]
isOneToOne: false
      referencedRelation: "selar_products"
      referencedColumns: ["id"]
    }
                  ]
                },"playback_sessions": {
                  Row: {
                    "ended_at": string | null,"expires_at": string,"id": string,"ip_hash": string | null,"last_heartbeat_at": string,"lesson_id": string,"started_at": string,"status": Database["public"]['Enums']["playback_status"],"user_agent": string | null,"user_id": string,"video_asset_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ended_at"?: string | null,"expires_at": string,"id"?: string,"ip_hash"?: string | null,"last_heartbeat_at"?: string,"lesson_id": string,"started_at"?: string,"status"?: Database["public"]['Enums']["playback_status"],"user_agent"?: string | null,"user_id": string,"video_asset_id": string
                  }
                  Update: {
                    "ended_at"?: string | null,"expires_at"?: string,"id"?: string,"ip_hash"?: string | null,"last_heartbeat_at"?: string,"lesson_id"?: string,"started_at"?: string,"status"?: Database["public"]['Enums']["playback_status"],"user_agent"?: string | null,"user_id"?: string,"video_asset_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "playback_sessions_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "playback_sessions_video_asset_id_fkey"
      columns: ["video_asset_id"]
isOneToOne: false
      referencedRelation: "video_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "country": string,"created_at": string,"full_name": string,"id": string,"marketing_consent": boolean,"phone": string | null,"status": Database["public"]['Enums']["account_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "country"?: string,"created_at"?: string,"full_name"?: string,"id": string,"marketing_consent"?: boolean,"phone"?: string | null,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Update: {
                    "country"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"marketing_consent"?: boolean,"phone"?: string | null,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"qualifications": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"name": string,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["content_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"questions": {
                  Row: {
                    "assessment_id": string,"created_at": string,"explanation": string,"id": string,"marks": number,"position": number,"prompt": string,"type": Database["public"]['Enums']["question_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assessment_id": string,"created_at"?: string,"explanation"?: string,"id"?: string,"marks"?: number,"position"?: number,"prompt": string,"type"?: Database["public"]['Enums']["question_type"],"updated_at"?: string
                  }
                  Update: {
                    "assessment_id"?: string,"created_at"?: string,"explanation"?: string,"id"?: string,"marks"?: number,"position"?: number,"prompt"?: string,"type"?: Database["public"]['Enums']["question_type"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questions_assessment_id_fkey"
      columns: ["assessment_id"]
isOneToOne: false
      referencedRelation: "assessments"
      referencedColumns: ["id"]
    }
                  ]
                },"reconciliation_cases": {
                  Row: {
                    "created_at": string,"id": string,"payment_event_id": string | null,"payment_id": string | null,"reason": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["case_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"payment_event_id"?: string | null,"payment_id"?: string | null,"reason": string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["case_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"payment_event_id"?: string | null,"payment_id"?: string | null,"reason"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["case_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reconciliation_cases_payment_event_id_fkey"
      columns: ["payment_event_id"]
isOneToOne: false
      referencedRelation: "payment_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reconciliation_cases_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"resources": {
                  Row: {
                    "created_at": string,"downloadable": boolean,"id": string,"lesson_id": string,"mime_type": string,"position": number,"size_bytes": number | null,"storage_path": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"downloadable"?: boolean,"id"?: string,"lesson_id": string,"mime_type": string,"position"?: number,"size_bytes"?: number | null,"storage_path": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"downloadable"?: boolean,"id"?: string,"lesson_id"?: string,"mime_type"?: string,"position"?: number,"size_bytes"?: number | null,"storage_path"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resources_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"security_flags": {
                  Row: {
                    "created_at": string,"details": NonNullable<Json>,"id": string,"kind": string,"resolved_at": string | null,"resolved_by": string | null,"severity": Database["public"]['Enums']["flag_severity"],"status": Database["public"]['Enums']["case_status"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"kind": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: Database["public"]['Enums']["flag_severity"],"status"?: Database["public"]['Enums']["case_status"],"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"kind"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"severity"?: Database["public"]['Enums']["flag_severity"],"status"?: Database["public"]['Enums']["case_status"],"user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"selar_products": {
                  Row: {
                    "active": boolean,"bundle_id": string | null,"checkout_url": string,"course_id": string | null,"created_at": string,"currency": string,"expected_amount_minor": number,"id": string,"selar_product_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"bundle_id"?: string | null,"checkout_url": string,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"expected_amount_minor": number,"id"?: string,"selar_product_code": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"bundle_id"?: string | null,"checkout_url"?: string,"course_id"?: string | null,"created_at"?: string,"currency"?: string,"expected_amount_minor"?: number,"id"?: string,"selar_product_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "selar_products_bundle_id_fkey"
      columns: ["bundle_id"]
isOneToOne: false
      referencedRelation: "bundles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "selar_products_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "description": string,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "description"?: string,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"site_content": {
                  Row: {
                    "body": string,"key": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"key": string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: string,"key"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"subjects": {
                  Row: {
                    "code": string | null,"created_at": string,"description": string,"exam_level_id": string,"id": string,"name": string,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["content_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string | null,"created_at"?: string,"description"?: string,"exam_level_id": string,"id"?: string,"name": string,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Update: {
                    "code"?: string | null,"created_at"?: string,"description"?: string,"exam_level_id"?: string,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subjects_exam_level_id_fkey"
      columns: ["exam_level_id"]
isOneToOne: false
      referencedRelation: "exam_levels"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"role": Database["public"]['Enums']["app_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"video_assets": {
                  Row: {
                    "created_at": string,"drm_enabled": boolean,"duration_seconds": number | null,"error_message": string | null,"id": string,"playback_id": string | null,"provider": string,"provider_asset_id": string | null,"provider_upload_id": string | null,"status": Database["public"]['Enums']["video_status"],"title": string,"updated_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"drm_enabled"?: boolean,"duration_seconds"?: number | null,"error_message"?: string | null,"id"?: string,"playback_id"?: string | null,"provider"?: string,"provider_asset_id"?: string | null,"provider_upload_id"?: string | null,"status"?: Database["public"]['Enums']["video_status"],"title"?: string,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"drm_enabled"?: boolean,"duration_seconds"?: number | null,"error_message"?: string | null,"id"?: string,"playback_id"?: string | null,"provider"?: string,"provider_asset_id"?: string | null,"provider_upload_id"?: string | null,"status"?: Database["public"]['Enums']["video_status"],"title"?: string,"updated_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "my_course_progress": {
                  Row: {
                    "completed_lessons": number | null,"course_id": string,"last_activity_at": string | null,"total_lessons": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "modules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_list_users":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_user"?: string }; Returns: {
              "active_enrolments": number,"created_at": string,"email": string,"full_name": string,"id": string,"last_sign_in_at": string,"phone": string,"roles": (Database["public"]['Enums']["app_role"])[],"status": Database["public"]['Enums']["account_status"]
            }[]
                           },
"aqm_review_passes":
{ Args: { "r": Omit<Database["public"]['Tables']["lesson_reviews"]['Row'], Database["public"]['Tables']["lesson_reviews"]['ComputedFields']> }; Returns: boolean
                           },
"can_access_course":
{ Args: { "p_course": string }; Returns: boolean
                           },
"can_view_lesson":
{ Args: { "p_lesson": string }; Returns: boolean
                           },
"get_assessment_paper":
{ Args: { "p_attempt": string }; Returns: Json
                           },
"get_attempt_review":
{ Args: { "p_attempt": string }; Returns: Json
                           },
"grant_course_access":
{ Args: { "p_course": string,"p_days"?: number,"p_reason": string,"p_source": Database["public"]['Enums']["enrolment_source"],"p_user": string }; Returns: string
                           },
"has_course_access":
{ Args: { "p_course": string,"p_user": string }; Returns: boolean
                           },
"has_role":
{ Args: { "p_role": Database["public"]['Enums']["app_role"] }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"move_lesson":
{ Args: { "p_direction": number,"p_lesson": string }; Returns: undefined
                           },
"move_module":
{ Args: { "p_direction": number,"p_module": string }; Returns: undefined
                           },
"record_lesson_progress":
{ Args: { "p_completed"?: boolean,"p_lesson": string,"p_position_seconds": number }; Returns: undefined
                           },
"revoke_enrolment":
{ Args: { "p_enrolment": string,"p_reason": string }; Returns: undefined
                           },
"set_account_status":
{ Args: { "p_status": Database["public"]['Enums']["account_status"],"p_user": string }; Returns: undefined
                           },
"start_assessment_attempt":
{ Args: { "p_assessment": string }; Returns: string
                           },
"submit_assessment_attempt":
{ Args: { "p_answers": Json,"p_attempt": string }; Returns: Json
                           }
          }
          Enums: {
            "account_status": "active"|"suspended","app_role": "super_admin"|"admin"|"student","aqm_decision": "pending"|"approved"|"rejected"|"further_review","aqm_recommendation": "approve"|"revise"|"reject","attempt_status": "in_progress"|"submitted"|"expired","case_status": "open"|"resolved"|"dismissed","content_status": "draft"|"published"|"archived","enrolment_source": "paid"|"complimentary"|"manual"|"bundle","enrolment_status": "active"|"expired"|"revoked"|"suspended","flag_severity": "low"|"medium"|"high","payment_event_status": "received"|"processed"|"rejected"|"duplicate"|"error","payment_match": "matched"|"unmatched"|"mismatch","payment_status": "pending"|"confirmed"|"refunded"|"disputed"|"rejected","playback_status": "active"|"ended"|"revoked","question_type": "single_choice"|"multiple_choice"|"true_false","video_status": "uploading"|"processing"|"ready"|"errored"|"revoked"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_status": ["active", "suspended"],"app_role": ["super_admin", "admin", "student"],"aqm_decision": ["pending", "approved", "rejected", "further_review"],"aqm_recommendation": ["approve", "revise", "reject"],"attempt_status": ["in_progress", "submitted", "expired"],"case_status": ["open", "resolved", "dismissed"],"content_status": ["draft", "published", "archived"],"enrolment_source": ["paid", "complimentary", "manual", "bundle"],"enrolment_status": ["active", "expired", "revoked", "suspended"],"flag_severity": ["low", "medium", "high"],"payment_event_status": ["received", "processed", "rejected", "duplicate", "error"],"payment_match": ["matched", "unmatched", "mismatch"],"payment_status": ["pending", "confirmed", "refunded", "disputed", "rejected"],"playback_status": ["active", "ended", "revoked"],"question_type": ["single_choice", "multiple_choice", "true_false"],"video_status": ["uploading", "processing", "ready", "errored", "revoked"]
          }
        }
} as const
